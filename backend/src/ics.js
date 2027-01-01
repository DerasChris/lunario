import { localNow } from './dates.js';

const pad = (n, w = 2) => String(n).padStart(w, '0');
const escape = (s) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');

/** El estándar pide líneas de 75 bytes como máximo, sin partir un carácter. */
function fold(line) {
  const out = [];
  let current = '';
  for (const ch of line) {
    if (Buffer.byteLength(current + ch) > 74) { out.push(current); current = ' '; }
    current += ch;
  }
  return [...out, current].join('\r\n');
}

/** Calendario que Google Calendar, Apple o el teléfono pueden suscribir. */
export function buildIcs(people, timezone) {
  const thisYear = localNow(timezone).today.getUTCFullYear();
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lunario//ES', 'X-WR-CALNAME:Cumpleaños · Lunario'];
  for (const p of people) {
    const leapling = p.month === 2 && p.day === 29;
    const year = p.year ?? thisYear;
    const day = leapling && p.year === null ? 28 : p.day;
    lines.push(
      'BEGIN:VEVENT',
      `UID:person-${p.id}@lunario`,
      'DTSTAMP:20270101T000000Z',
      `DTSTART;VALUE=DATE:${pad(year, 4)}${pad(p.month)}${pad(day)}`,
      leapling ? 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1' : 'RRULE:FREQ=YEARLY',
      `SUMMARY:${escape(`🎂 ${p.name}${p.year ? ` (${p.year})` : ''}`)}`,
      ...(p.notes ? [`DESCRIPTION:${escape(p.notes)}`] : []),
      'TRANSP:TRANSPARENT',
      ...(p.remind ? ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Cumpleaños', 'TRIGGER:-PT15H', 'END:VALARM'] : []),
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
