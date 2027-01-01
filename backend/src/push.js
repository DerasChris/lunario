import { createHash } from 'node:crypto';
import * as webpush from 'web-push';
import { config } from './config.js';
import { query } from './db.js';

export const pushEnabled = Boolean(config.vapid.publicKey && config.vapid.privateKey);
const GONE = [404, 410]; // el navegador canceló la suscripción

export async function saveSubscription(userId, { endpoint, keys }) {
  const hash = createHash('sha256').update(endpoint).digest('hex');
  await query(
    `INSERT INTO push_subscriptions (user_id, endpoint_hash, endpoint, p256dh, auth) VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE user_id = VALUES(user_id), p256dh = VALUES(p256dh), auth = VALUES(auth)`,
    [userId, hash, endpoint, keys.p256dh, keys.auth],
  );
}

export const removeSubscription = (userId, endpoint) =>
  query('DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint_hash = ?',
    [userId, createHash('sha256').update(endpoint).digest('hex')]);

/** Envía a todos los navegadores del usuario. Devuelve a cuántos llegó. */
export async function sendPush(userId, message) {
  if (!pushEnabled) return 0;
  const rows = await query('SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ?', [userId]);
  const results = await Promise.all(rows.map(async (row) => {
    try {
      await webpush.sendNotification(
        { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
        JSON.stringify(message),
        { TTL: 24 * 3600, timeout: 10_000, vapidDetails: config.vapid },
      );
      return true;
    } catch (err) {
      if (GONE.includes(err.statusCode)) await query('DELETE FROM push_subscriptions WHERE id = ?', [row.id]);
      else console.error('Push:', err.statusCode ?? '', err.message);
      return false;
    }
  }));
  return results.filter(Boolean).length;
}
