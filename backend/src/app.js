import { randomBytes } from 'node:crypto';
import express from 'express';
import { ZodError } from 'zod';
import { DUMMY_HASH, hashPassword, issueToken, requireUser, revokeToken, sameSecret, verifyPassword } from './auth.js';
import { config } from './config.js';
import { query } from './db.js';
import { buildIcs } from './ics.js';
import { mailEnabled, sendTestMail } from './reminders.js';
import { loginSchema, personSchema, registerSchema, settingsSchema } from './schemas.js';

export const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

const toPerson = ({ user_id, created_at, remind, ...p }) => ({ ...p, remind: Boolean(remind) });
const listPeople = async (userId) =>
  (await query('SELECT * FROM people WHERE user_id = ? ORDER BY month, day, name', [userId])).map(toPerson);

app.get('/health', async (req, res) => {
  await query('SELECT 1');
  res.json({ ok: true });
});

// ── Cuentas ─────────────────────────────────────────────
app.post('/auth/register', async (req, res) => {
  const data = registerSchema.parse(req.body);
  if (!config.inviteCode || !sameSecret(data.invite, config.inviteCode)) {
    return res.status(403).json({ error: 'El código de invitación no es correcto.' });
  }
  try {
    const { insertId } = await query(
      'INSERT INTO users (name, email, password_hash, feed_token, settings) VALUES (?, ?, ?, ?, ?)',
      [data.name, data.email, await hashPassword(data.password), randomBytes(24).toString('hex'), JSON.stringify(settingsSchema.parse({}))],
    );
    res.status(201).json({ token: await issueToken(insertId) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ya hay una cuenta con ese correo.' });
    throw err;
  }
});

app.post('/auth/login', async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const [user] = await query('SELECT id, password_hash FROM users WHERE email = ?', [email]);
  const ok = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) return res.status(401).json({ error: 'El correo o la contraseña no coinciden.' });
  res.json({ token: await issueToken(user.id) });
});

// ── Calendario para el teléfono (el token secreto va en la URL) ──
app.get('/feed/:token', async (req, res) => {
  const [user] = await query('SELECT id, settings FROM users WHERE feed_token = ?', [req.params.token]);
  if (!user) return res.status(404).json({ error: 'Calendario no encontrado.' });
  const { reminders } = settingsSchema.parse(user.settings);
  res.type('text/calendar').send(buildIcs(await listPeople(user.id), reminders.timezone));
});

// ── Desde aquí todo necesita sesión ─────────────────────
app.use(requireUser);

app.post('/auth/logout', async (req, res) => {
  await revokeToken(req);
  res.status(204).end();
});

app.get('/me', async (req, res) => {
  const { name, email, feed_token, settings, id } = req.user;
  res.json({ name, email, feedToken: feed_token, mailEnabled, settings: settingsSchema.parse(settings), people: await listPeople(id) });
});

app.put('/settings', async (req, res) => {
  const settings = settingsSchema.parse(req.body);
  await query('UPDATE users SET settings = ? WHERE id = ?', [JSON.stringify(settings), req.user.id]);
  res.json(settings);
});

app.post('/feed/rotate', async (req, res) => {
  const feedToken = randomBytes(24).toString('hex');
  await query('UPDATE users SET feed_token = ? WHERE id = ?', [feedToken, req.user.id]);
  res.json({ feedToken });
});

app.post('/reminders/test', async (req, res) => {
  if (!mailEnabled) return res.status(409).json({ error: 'El servidor todavía no tiene un correo configurado (SMTP).' });
  try {
    await sendTestMail(req.user);
    res.json({ ok: true });
  } catch (err) {
    console.error('Correo de prueba:', err.message);
    res.status(502).json({ error: 'El servidor de correo rechazó el envío. Revisa los datos SMTP.' });
  }
});

const columns = ['name', 'day', 'month', 'year', 'category', 'color', 'notes', 'remind'];
const values = (p) => columns.map((c) => p[c]);
const getPerson = async (id, userId) => {
  const [row] = await query('SELECT * FROM people WHERE id = ? AND user_id = ?', [id, userId]);
  return row && toPerson(row);
};

app.post('/people', async (req, res) => {
  const person = personSchema.parse(req.body);
  const { insertId } = await query(
    `INSERT INTO people (${columns.join(', ')}, user_id) VALUES (${columns.map(() => '?').join(', ')}, ?)`,
    [...values(person), req.user.id],
  );
  res.status(201).json(await getPerson(insertId, req.user.id));
});

app.put('/people/:id', async (req, res) => {
  const person = personSchema.parse(req.body);
  await query(
    `UPDATE people SET ${columns.map((c) => `${c} = ?`).join(', ')} WHERE id = ? AND user_id = ?`,
    [...values(person), req.params.id, req.user.id],
  );
  const saved = await getPerson(req.params.id, req.user.id);
  if (!saved) return res.status(404).json({ error: 'Esa persona ya no está en la lista.' });
  res.json(saved);
});

app.delete('/people/:id', async (req, res) => {
  await query('DELETE FROM people WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  res.status(204).end();
});

app.use((req, res) => res.status(404).json({ error: 'No encontrado.' }));

app.use((err, req, res, next) => {
  if (err instanceof ZodError) return res.status(422).json({ error: err.issues[0].message, field: err.issues[0].path.join('.') });
  if (err.status && err.status < 500) return res.status(err.status).json({ error: 'Petición inválida.' });
  console.error(err);
  res.status(500).json({ error: 'Algo falló en el servidor.' });
});
