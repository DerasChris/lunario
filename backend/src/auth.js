import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { query } from './db.js';

const scrypt = promisify(scryptCb);
const TOKEN_DAYS = 30;

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  const [salt, key] = stored.split(':').map((s) => Buffer.from(s, 'hex'));
  return timingSafeEqual(key, await scrypt(password, salt, 64));
}

// Para tardar lo mismo cuando el correo no existe.
export const DUMMY_HASH = await hashPassword(randomBytes(16).toString('hex'));

const sha256 = (s) => createHash('sha256').update(s).digest('hex');

export const sameSecret = (a, b) => timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));

/** La base de datos solo guarda el hash: si se filtra, los tokens no sirven. */
export async function issueToken(userId) {
  const token = randomBytes(32).toString('hex');
  await query('DELETE FROM tokens WHERE expires_at < UTC_TIMESTAMP()');
  await query(
    `INSERT INTO tokens (token_hash, user_id, expires_at) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL ${TOKEN_DAYS} DAY)`,
    [sha256(token), userId],
  );
  return token;
}

const bearer = (req) => (req.get('authorization') || '').replace(/^Bearer /i, '');

export const revokeToken = (req) => query('DELETE FROM tokens WHERE token_hash = ?', [sha256(bearer(req))]);

export async function requireUser(req, res, next) {
  const [user] = await query(
    `SELECT u.id, u.name, u.email, u.feed_token, u.settings
       FROM tokens t JOIN users u ON u.id = t.user_id
      WHERE t.token_hash = ? AND t.expires_at > UTC_TIMESTAMP()`,
    [sha256(bearer(req))],
  );
  if (!user) return res.status(401).json({ error: 'Tu sesión terminó. Entra de nuevo.' });
  req.user = user;
  next();
}
