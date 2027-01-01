// Uso: node src/reset-password.js correo@ejemplo.com
// Crea una contraseña nueva, la muestra una vez y cierra las sesiones abiertas.
import { randomBytes } from 'node:crypto';
import { hashPassword } from './auth.js';
import { pool, query } from './db.js';

const email = (process.argv[2] || '').trim().toLowerCase();
const [user] = await query('SELECT id FROM users WHERE email = ?', [email]);
if (!user) {
  console.error('No hay ninguna cuenta con ese correo.');
  process.exitCode = 1;
} else {
  const password = randomBytes(9).toString('base64url');
  await query('UPDATE users SET password_hash = ? WHERE id = ?', [await hashPassword(password), user.id]);
  await query('DELETE FROM tokens WHERE user_id = ?', [user.id]);
  console.log(`Contraseña nueva: ${password}`);
}
await pool.end();
