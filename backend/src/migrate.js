import { readdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import mysql from 'mysql2/promise';
import { config } from './config.js';

const dir = new URL('../migrations/', import.meta.url);

/** Aplica, en orden, los .sql de /migrations que todavía no se han aplicado. */
export async function migrate() {
  const db = await mysql.createConnection({ ...config.db, multipleStatements: true });
  try {
    await db.query('CREATE TABLE IF NOT EXISTS migrations (name VARCHAR(190) PRIMARY KEY, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)');
    const [rows] = await db.query('SELECT name FROM migrations');
    const done = new Set(rows.map((r) => r.name));
    const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
    for (const file of files) {
      if (done.has(file)) continue;
      await db.query(await readFile(new URL(file, dir), 'utf8'));
      await db.query('INSERT INTO migrations (name) VALUES (?)', [file]);
      console.log(`Migración aplicada: ${file}`);
    }
  } finally {
    await db.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await migrate();
