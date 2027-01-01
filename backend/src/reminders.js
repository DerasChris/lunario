import nodemailer from 'nodemailer';
import { config } from './config.js';
import { query } from './db.js';
import { daysBetween, iso, localNow, nextOccurrence } from './dates.js';
import { settingsSchema } from './schemas.js';

export const mailEnabled = Boolean(config.smtp.host);

const transport = mailEnabled && nodemailer.createTransport({
  host: config.smtp.host,
  port: config.smtp.port,
  secure: config.smtp.port === 465,
  auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.password } : undefined,
});

const send = (to, subject, text) => transport.sendMail({ from: config.smtp.from, to, subject, text });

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

export function composeMail(user, due) {
  const lines = due.map(({ person, date, days }) => {
    const age = person.year ? ` y cumple ${Number(date.slice(0, 4)) - person.year}` : '';
    const notes = person.notes ? `\n  ${person.notes}` : '';
    return `• ${person.name}: ${when(days)} (${date.split('-').reverse().join('/')})${age}${notes}`;
  });
  const first = due[0];
  const extra = due.length > 1 ? ` y ${due.length - 1} más` : '';
  return {
    subject: `🎂 ${first.person.name}, ${when(first.days)}${extra}`,
    text: `Hola, ${user.name}:\n\n${lines.join('\n')}\n\n${config.appUrl}`,
  };
}

export async function runReminders(deliver = send, now = new Date()) {
  const users = await query('SELECT id, name, email, settings FROM users');
  for (const user of users) {
    try {
      const { reminders } = settingsSchema.parse(user.settings);
      const { today, hour } = localNow(reminders.timezone, now);
      if (!reminders.email || hour < reminders.hour) continue;

      const people = await query('SELECT * FROM people WHERE user_id = ?', [user.id]);
      const due = [];
      for (const item of dueReminders(people, reminders.daysBefore, today)) {
        const [sent] = await query(
          'SELECT 1 FROM reminder_log WHERE person_id = ? AND occurs_on = ? AND days_before <= ?',
          [item.person.id, item.date, item.lead],
        );
        if (!sent) due.push(item);
      }
      if (!due.length) continue;

      const { subject, text } = composeMail(user, due);
      await deliver(user.email, subject, text);
      // Se anota después de enviar: si el correo falla, se reintenta en la próxima vuelta.
      for (const item of due) {
        await query('INSERT IGNORE INTO reminder_log (person_id, occurs_on, days_before) VALUES (?, ?, ?)',
          [item.person.id, item.date, item.lead]);
      }
      console.log(`Aviso enviado al usuario ${user.id}: ${due.length} cumpleaños`);
    } catch (err) {
      console.error(`No se pudo avisar al usuario ${user.id}:`, err.message);
    }
  }
}

export const sendTestMail = (user) =>
  send(user.email, '🌙 Lunario: los avisos funcionan', `Hola, ${user.name}: este es un correo de prueba. Todo listo.\n\n${config.appUrl}`);

export function startReminders(everyMinutes = 15) {
  if (!mailEnabled) return console.log('Sin SMTP_HOST: los avisos por correo están apagados.');
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try { await runReminders(); } catch (err) { console.error('Avisos:', err.message); } finally { running = false; }
  };
  tick();
  setInterval(tick, everyMinutes * 60_000);
}
