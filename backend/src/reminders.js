import nodemailer from 'nodemailer';
import { config } from './config.js';
import { pool, query } from './db.js';
import { daysBetween, iso, localNow, nextOccurrence } from './dates.js';
import { sendPush } from './push.js';
import { settingsSchema } from './schemas.js';

export const mailEnabled = Boolean(config.smtp.host);

const transport = mailEnabled && nodemailer.createTransport({
  host: config.smtp.host,
  port: config.smtp.port,
  secure: config.smtp.port === 465,
  auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.password } : undefined,
});

const sendMail = (to, subject, text) => transport.sendMail({ from: config.smtp.from, to, subject, text });

/**
 * Avisos que tocan hoy. Cada persona usa solo el plazo más cercano que ya se
 * cumplió, así un servidor apagado un día no se salta un aviso ni manda tres.
 */
export function dueReminders(people, daysBefore, today) {
  const due = [];
  for (const person of people) {
    if (!person.remind) continue;
    const date = nextOccurrence(person, today);
    const days = daysBetween(today, date);
    const lead = daysBefore.filter((d) => d >= days).sort((a, b) => a - b)[0];
    if (lead !== undefined) due.push({ person, date: iso(date), days, lead });
  }
  return due.sort((a, b) => a.days - b.days);
}

const when = (days) => (days === 0 ? 'hoy' : days === 1 ? 'mañana' : `en ${days} días`);
const ageText = ({ person, date }) => (person.year && date.slice(0, 4) > person.year ? ` y cumple ${date.slice(0, 4) - person.year}` : '');

export function composeMail(user, due) {
  const lines = due.map((item) => {
    const notes = item.person.notes ? `\n  ${item.person.notes}` : '';
    return `• ${item.person.name}: ${when(item.days)} (${item.date.split('-').reverse().join('/')})${ageText(item)}${notes}`;
  });
  const first = due[0];
  const extra = due.length > 1 ? ` y ${due.length - 1} más` : '';
  return {
    subject: `🎂 ${first.person.name}, ${when(first.days)}${extra}`,
    text: `Hola, ${user.name}:\n\n${lines.join('\n')}\n\n${config.appUrl}`,
  };
}

export function composePush(due) {
  const first = due[0];
  if (due.length === 1) {
    return {
      title: first.days === 0 ? `Hoy es el cumpleaños de ${first.person.name}` : `${first.person.name}, ${when(first.days)}`,
      body: first.person.notes || (first.days === 0 ? 'Buen momento para llamar.' : `Cumpleaños el ${first.date.split('-').reverse().join('/')}${ageText(first)}`),
      tag: `${first.person.id}-${first.date}`,
    };
  }
  return {
    title: `${due.length} cumpleaños cerca`,
    body: due.slice(0, 5).map((d) => `${d.person.name}: ${when(d.days)}`).join('\n'),
    tag: `varios-${first.date}`,
  };
}

async function unsent(due, channel) {
  const out = [];
  for (const item of due) {
    const [sent] = await query(
      'SELECT 1 FROM reminder_log WHERE person_id = ? AND occurs_on = ? AND days_before <= ? AND channel = ?',
      [item.person.id, item.date, item.lead, channel],
    );
    if (!sent) out.push(item);
  }
  return out;
}

export const logReminder = (personId, date, lead, channel) =>
  query('INSERT IGNORE INTO reminder_log (person_id, occurs_on, days_before, channel) VALUES (?, ?, ?, ?)', [personId, date, lead, channel]);

/** Cada canal devuelve true si el aviso salió de verdad. */
const channels = {
  email: async (user, due) => {
    const { subject, text } = composeMail(user, due);
    await sendMail(user.email, subject, text);
    return true;
  },
  push: async (user, due) => (await sendPush(user.id, composePush(due))) > 0,
};

async function checkUser(user, deliver, now) {
  const { reminders } = settingsSchema.parse(user.settings);
  const { today, hour } = localNow(reminders.timezone, now);
  if (hour < reminders.hour) return;
  const due = dueReminders(await query('SELECT * FROM people WHERE user_id = ?', [user.id]), reminders.daysBefore, today);

  for (const [channel, send] of Object.entries(deliver)) {
    if (channel === 'email' && !reminders.email) continue;
    try {
      const items = await unsent(due, channel);
      // Se anota después de enviar: si falla, se reintenta en la próxima vuelta.
      if (!items.length || !(await send(user, items))) continue;
      for (const item of items) await logReminder(item.person.id, item.date, item.lead, channel);
      console.log(`${now.toISOString()} ${channel}: ${items.length} aviso(s) al usuario ${user.id}`);
    } catch (err) {
      console.error(`${now.toISOString()} ${channel}: falló el aviso al usuario ${user.id}:`, err.message);
    }
  }
}

export async function runReminders(deliver, now = new Date()) {
  const active = deliver ?? (mailEnabled ? channels : { push: channels.push });
  // Si una revisión tarda más que el intervalo del cron, la siguiente no se encima.
  const lock = await pool.getConnection();
  try {
    const [[{ free }]] = await lock.query("SELECT GET_LOCK('lunario_avisos', 0) AS free");
    if (!free) return;
    try {
      await query("INSERT INTO app_state (name, updated_at) VALUES ('cron', UTC_TIMESTAMP()) ON DUPLICATE KEY UPDATE updated_at = UTC_TIMESTAMP()");
      for (const user of await query('SELECT id, name, email, settings FROM users')) {
        try { await checkUser(user, active, now); } catch (err) { console.error(`Usuario ${user.id}:`, err.message); }
      }
    } finally {
      await lock.query("SELECT RELEASE_LOCK('lunario_avisos')");
    }
  } finally {
    lock.release();
  }
}

/** Cuándo corrió el cron por última vez, o null si nunca. */
export async function lastCron() {
  const [row] = await query("SELECT updated_at FROM app_state WHERE name = 'cron'");
  return row ? `${row.updated_at.replace(' ', 'T')}Z` : null;
}

/** Avisos que la persona ya marcó como vistos dentro de la app. */
export const seenReminders = (userId) => query(
  `SELECT l.person_id AS personId, l.occurs_on AS date, l.days_before AS lead_days
     FROM reminder_log l JOIN people p ON p.id = l.person_id
    WHERE p.user_id = ? AND l.channel = 'seen' AND l.occurs_on >= CURRENT_DATE - INTERVAL 2 DAY`, [userId],
);

export const sendTestMail = (user) =>
  sendMail(user.email, '🌙 Lunario: los avisos funcionan', `Hola, ${user.name}: este es un correo de prueba. Todo listo.\n\n${config.appUrl}`);
