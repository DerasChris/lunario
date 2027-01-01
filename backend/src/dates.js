const DAY = 86_400_000;

export const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Quien nació el 29 de febrero celebra el 28 en los años que no son bisiestos. */
export function occurrence(person, year) {
  const day = person.month === 2 && person.day === 29 && !isLeap(year) ? 28 : person.day;
  return new Date(Date.UTC(year, person.month - 1, day));
}

export function nextOccurrence(person, today) {
  const thisYear = occurrence(person, today.getUTCFullYear());
  return thisYear >= today ? thisYear : occurrence(person, today.getUTCFullYear() + 1);
}

export const daysBetween = (a, b) => Math.round((b - a) / DAY);
export const iso = (d) => d.toISOString().slice(0, 10);

/** Fecha (a medianoche UTC) y hora que son ahora mismo en una zona horaria. */
export function localNow(timezone, now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: timezone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric',
    }).formatToParts(now).map((p) => [p.type, Number(p.value)]),
  );
  return { today: new Date(Date.UTC(parts.year, parts.month - 1, parts.day)), hour: parts.hour };
}
