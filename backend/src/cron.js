// Lo ejecuta el cron del servidor. Revisa los avisos pendientes y termina.
import { pool } from './db.js';
import { runReminders } from './reminders.js';

try {
  await runReminders();
} catch (err) {
  console.error(new Date().toISOString(), 'Cron:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
