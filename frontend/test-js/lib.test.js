import assert from 'node:assert/strict';
import test from 'node:test';
import { activeReminders, celebrationDay, daysInMonth, easter, holidays, monthGrid, nextBirthday, shiftMonth, todayIn, utc } from '../resources/js/lib/dates.js';
import { illumination, litPath, monthPhases, phaseAt } from '../resources/js/lib/moon.js';
import { SAINTS } from '../resources/js/lib/saints.js';

const iso = (d) => d.toISOString().slice(0, 10);

test('las fases coinciden con eclipses conocidos (un eclipse de Sol es luna nueva)', () => {
  const cases = [['2024-04-08T18:21Z', 4], ['2026-08-12T17:37Z', 8], ['2027-08-02T10:05Z', 8]];
  for (const [when, month] of cases) {
    const date = new Date(when);
    const moon = monthPhases(date.getUTCFullYear(), month, 'UTC').find((p) => p.quarter === 0 && p.day === date.getUTCDate());
    assert.ok(moon, when);
    assert.ok(Math.abs(moon.time - date) < 5 * 60_000, `${when} → ${moon.time.toISOString()}`);
  }
});

test('cada año tiene 12 o 13 lunas llenas y la fase avanza sin saltos', () => {
  for (const year of [2027, 2028, 2050, 2100]) {
    let full = 0;
    for (let m = 1; m <= 12; m++) full += monthPhases(year, m, 'America/El_Salvador').filter((p) => p.quarter === 2).length;
    assert.ok(full === 12 || full === 13, `${year}: ${full}`);
    let prev = phaseAt(utc(year, 1, 1));
    for (let d = 2; d <= 366; d++) {
      const now = phaseAt(utc(year, 1, d));
      const step = (now - prev + 1) % 1;
      assert.ok(step > 0.02 && step < 0.05, `${year} día ${d}: ${step}`);
      prev = now;
    }
  }
});

test('la iluminación y el dibujo siguen la fase', () => {
  assert.ok(illumination(0) < 0.001 && illumination(0.5) > 0.999);
  assert.match(litPath(0.25), /^M0 -10 A10 10 0 0 1 0 10/);
});

test('Semana Santa y feriados', () => {
  assert.equal(iso(easter(2027)), '2027-03-28');
  assert.equal(iso(easter(2028)), '2028-04-16');
  assert.equal(holidays(2027, 3, 'sv').get(26), 'Viernes Santo');
  assert.equal(holidays(2027, 3, 'none').size, 0);
});

test('cuadrícula y navegación de meses', () => {
  assert.equal(monthGrid(2027, 1, 0).indexOf(1), 5); // viernes
  assert.equal(monthGrid(2027, 1, 1).indexOf(1), 4);
  assert.equal(monthGrid(2027, 1).length, 42);
  assert.deepEqual(shiftMonth({ year: 2027, month: 12 }, 1), { year: 2028, month: 1 });
  assert.deepEqual(shiftMonth({ year: 2027, month: 1 }, -1), { year: 2026, month: 12 });
});

test('próximo cumpleaños, edad y 29 de febrero', () => {
  const p = { day: 29, month: 2, year: 2000 };
  assert.equal(celebrationDay(p, 2027), 28);
  assert.deepEqual(nextBirthday(p, utc(2027, 3, 1)), { date: utc(2028, 2, 29), days: 365, age: 28 });
  assert.equal(nextBirthday({ day: 1, month: 1, year: null }, utc(2027, 1, 1)).days, 0);
});

test('hoy depende de la zona horaria', () => {
  assert.equal(iso(todayIn('America/El_Salvador', new Date('2027-01-01T03:00Z'))), '2026-12-31');
});

test('el santoral tiene un nombre por día', () => {
  SAINTS.forEach((m, i) => assert.equal(m.length, daysInMonth(2028, i + 1), `mes ${i + 1}`));
});

test('recordatorios: aparecen a tiempo y «Listo» los quita hasta el siguiente plazo', () => {
  const ana = { id: 1, name: 'Ana', day: 10, month: 3, year: null, remind: true };
  const on = (day, seen = []) => activeReminders([ana], [0, 1, 7], utc(2027, 3, day), seen);
  assert.equal(on(2).length, 0);
  assert.equal(on(3)[0].lead, 7);
  const seen = [{ personId: 1, date: '2027-03-10', lead: 7 }];
  assert.equal(on(5, seen).length, 0);
  assert.equal(on(9, seen)[0].lead, 1);
  assert.equal(activeReminders([{ ...ana, remind: false }], [0], utc(2027, 3, 10), []).length, 0);
});
