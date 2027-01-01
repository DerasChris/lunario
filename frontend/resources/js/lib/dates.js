export const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
export const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const DAY = 86_400_000;

// Las fechas del calendario se guardan como medianoche UTC para que la zona
// horaria del navegador nunca mueva un cumpleaños de día.
export const utc = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
export const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const dayOfYear = (d) => Math.round((d - utc(d.getUTCFullYear(), 1, 1)) / DAY);
export const addDays = (d, n) => new Date(d.getTime() + n * DAY);
export const longDate = (d) => `${d.getUTCDate()} de ${MONTHS[d.getUTCMonth()].toLowerCase()}`;

export function shiftMonth({ year, month }, n) {
  const i = year * 12 + month - 1 + n;
  return { year: Math.floor(i / 12), month: (i % 12) + 1 };
}

export function todayIn(timeZone, now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric' })
    .formatToParts(now).map((x) => [x.type, Number(x.value)]));
  return utc(p.year, p.month, p.day);
}

/** Día del mes en que se celebra ese año: el 29 de febrero pasa al 28 si hace falta. */
export const celebrationDay = (p, year) => (p.month === 2 && p.day === 29 && !isLeap(year) ? 28 : p.day);

export function nextBirthday(p, today) {
  const y = today.getUTCFullYear();
  let date = utc(y, p.month, celebrationDay(p, y));
  if (date < today) date = utc(y + 1, p.month, celebrationDay(p, y + 1));
  return { date, days: Math.round((date - today) / DAY), age: ageIn(p, date.getUTCFullYear()) };
}

export const ageIn = (p, year) => (p.year && year > p.year ? year - p.year : null);

/** Cuadrícula del mes: null en los huecos, siempre semanas completas. */
export function monthGrid(year, month, weekStart = 0) {
  const lead = (utc(year, month, 1).getUTCDay() - weekStart + 7) % 7;
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth(year, month) }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return cells;
}

export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return utc(y, Math.floor(n / 31), (n % 31) + 1);
}

const FIXED = {
  sv: { '1-1': 'Año Nuevo', '5-1': 'Día del Trabajo', '5-10': 'Día de la Madre', '6-17': 'Día del Padre', '8-6': 'Divino Salvador del Mundo', '9-15': 'Independencia', '11-2': 'Día de los Difuntos', '12-25': 'Navidad' },
};

/** Feriados del mes: Map(día → nombre). */
export function holidays(year, month, country) {
  const out = new Map();
  if (!FIXED[country]) return out;
  for (const [key, name] of Object.entries(FIXED[country])) {
    const [m, d] = key.split('-').map(Number);
    if (m === month) out.set(d, name);
  }
  for (const [offset, name] of [[-3, 'Jueves Santo'], [-2, 'Viernes Santo'], [-1, 'Sábado Santo']]) {
    const d = addDays(easter(year), offset);
    if (d.getUTCMonth() + 1 === month) out.set(d.getUTCDate(), name);
  }
  return out;
}

/** Recordatorios activos hoy y sin marcar como vistos. Misma regla que usa el cron. */
export function activeReminders(people, daysBefore, today, seen) {
  return people.filter((p) => p.remind).flatMap((p) => {
    const next = nextBirthday(p, today);
    const lead = daysBefore.filter((d) => d >= next.days).sort((a, b) => a - b)[0];
    if (lead === undefined) return [];
    const date = next.date.toISOString().slice(0, 10);
    const done = seen.some((s) => s.personId === p.id && s.date === date && s.lead <= lead);
    return done ? [] : [{ p, next, date, lead }];
  }).sort((a, b) => a.next.days - b.next.days);
}
