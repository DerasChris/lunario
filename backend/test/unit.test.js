import assert from 'node:assert/strict';
import test from 'node:test';
import { daysBetween, iso, localNow, nextOccurrence } from '../src/dates.js';
import { buildIcs } from '../src/ics.js';
import { composeMail, composePush, dueReminders } from '../src/reminders.js';
import { personSchema, settingsSchema, subscriptionSchema } from '../src/schemas.js';

const d = (s) => new Date(`${s}T00:00:00Z`);
const person = (o) => ({ id: 1, name: 'Ana', day: 10, month: 3, year: null, notes: '', remind: 1, ...o });

test('el próximo cumpleaños cruza el fin de año', () => {
  assert.equal(iso(nextOccurrence(person({ day: 2, month: 1 }), d('2027-12-30'))), '2028-01-02');
  assert.equal(iso(nextOccurrence(person(), d('2027-03-10'))), '2027-03-10');
});

test('29 de febrero se celebra el 28 si el año no es bisiesto', () => {
  const p = person({ day: 29, month: 2 });
  assert.equal(iso(nextOccurrence(p, d('2027-01-01'))), '2027-02-28');
  assert.equal(iso(nextOccurrence(p, d('2028-01-01'))), '2028-02-29');
});

test('la fecha local respeta la zona horaria', () => {
  const { today, hour } = localNow('America/El_Salvador', new Date('2027-01-01T03:30:00Z'));
  assert.equal(iso(today), '2026-12-31');
  assert.equal(hour, 21);
});

test('los avisos eligen el plazo más cercano que ya se cumplió', () => {
  const lead = (day) => dueReminders([person()], [0, 1, 7], d(day))[0]?.lead;
  assert.equal(lead('2027-03-02'), undefined);
  assert.equal(lead('2027-03-03'), 7);
  assert.equal(lead('2027-03-05'), 7);
  assert.equal(lead('2027-03-09'), 1);
  assert.equal(lead('2027-03-10'), 0);
  assert.equal(dueReminders([person({ remind: 0 })], [0], d('2027-03-10')).length, 0);
});

test('el correo dice la edad que cumple', () => {
  const due = dueReminders([person({ year: 2000 })], [7], d('2027-03-09'));
  const mail = composeMail({ name: 'Lu' }, due);
  assert.match(mail.subject, /Ana, mañana/);
  assert.match(mail.text, /cumple 27/);
  assert.equal(daysBetween(d('2027-03-09'), d('2027-03-10')), 1);
});

test('el .ics escapa el texto y limita las líneas a 75 bytes', () => {
  const ics = buildIcs([person({ name: 'José; Ñandú, '.repeat(8), day: 29, month: 2 })], 'America/El_Salvador');
  assert.ok(ics.includes('BYMONTHDAY=-1'));
  assert.ok(ics.includes('\\;'));
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75);
});

test('se rechazan fechas imposibles', () => {
  const ok = (o) => personSchema.safeParse({ name: 'Ana', ...o }).success;
  assert.ok(ok({ day: 29, month: 2 }));
  assert.ok(!ok({ day: 30, month: 2 }));
  assert.ok(!ok({ day: 29, month: 2, year: 2027 }));
  assert.ok(!ok({ day: 31, month: 4 }));
});

test('los ajustes vacíos se completan con los valores por defecto', () => {
  const s = settingsSchema.parse({});
  assert.equal(s.print.size, 'letter');
  assert.deepEqual(s.reminders.daysBefore, [0, 1, 7]);
});

test('la notificación resume uno o varios cumpleaños', () => {
  const people = [person({ year: 2000 }), person({ id: 2, name: 'Luis', day: 11 })];
  const one = composePush(dueReminders(people.slice(0, 1), [0, 1], d('2027-03-10')));
  assert.equal(one.title, 'Hoy es el cumpleaños de Ana');
  const many = composePush(dueReminders(people, [0, 1], d('2027-03-10')));
  assert.equal(many.title, '2 cumpleaños cerca');
  assert.equal(many.body, 'Ana: hoy\nLuis: mañana');
});

test('solo se aceptan servicios de push conocidos', () => {
  const ok = (endpoint) => subscriptionSchema.safeParse({ endpoint, keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) } }).success;
  assert.ok(ok('https://fcm.googleapis.com/fcm/send/abc'));
  assert.ok(ok('https://updates.push.services.mozilla.com/wpush/v2/abc'));
  assert.ok(ok('https://web.push.apple.com/abc'));
  assert.ok(!ok('http://fcm.googleapis.com/x'));
  assert.ok(!ok('https://127.0.0.1/x'));
  assert.ok(!ok('https://fcm.googleapis.com.malo.com/x'));
  assert.ok(!ok('https://fcm.googleapis.com:8443/x'));
});
