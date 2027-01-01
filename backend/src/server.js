import { app } from './app.js';
import { config } from './config.js';
import { pool } from './db.js';
import { migrate } from './migrate.js';
import { startReminders } from './reminders.js';

await migrate();
const server = app.listen(config.port, config.host, () => console.log(`API de Lunario en el puerto ${config.port}`));
startReminders();

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => server.close(() => pool.end().then(() => process.exit(0))));
}
