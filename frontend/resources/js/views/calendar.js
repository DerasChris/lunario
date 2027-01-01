import { h, reducedMotion } from '../dom.js';
import { MONTHS, celebrationDay, shiftMonth } from '../lib/dates.js';
import { openPerson } from '../person-dialog.js';
import { monthSheet } from '../sheet.js';
import { store, today } from '../store.js';

export function calendarView(root) {
  const wall = h('div', { class: 'wall' });
  const list = h('ul', { class: 'month-list' });
  const year = h('input', { type: 'number', min: 1900, max: 2200, 'aria-label': 'Año', onchange: (e) => {
    const y = Number(e.target.value);
    if (y >= 1900 && y <= 2200) go({ ...store.cursor, year: y }); else e.target.value = store.cursor.year;
  } });
  const month = h('select', { 'aria-label': 'Mes', onchange: (e) => go({ ...store.cursor, month: Number(e.target.value) }) },
    MONTHS.map((m, i) => h('option', { value: String(i + 1) }, m)));

  const build = () => monthSheet({
    ...store.cursor, people: store.people, print: store.settings.print, timeZone: store.settings.reminders.timezone,
    live: {
      today: today(),
      onDay: (day) => openPerson({ day, month: store.cursor.month }, draw),
      onPerson: (p) => openPerson(p, draw),
    },
  });

  function draw() {
    const { year: y, month: m } = store.cursor;
    wall.querySelectorAll('.sheet').forEach((s) => s.remove());
    wall.append(build());
    year.value = y;
    month.value = String(m);
    const people = store.people.filter((p) => p.month === m).map((p) => ({ p, day: celebrationDay(p, y) })).sort((a, b) => a.day - b.day);
    list.replaceChildren(...(people.length
      ? people.map(({ p, day }) => h('li', {}, h('button', { type: 'button', onclick: () => openPerson(p, draw) },
        h('b', { style: { '--c': p.color } }, String(day)), h('span', {}, p.name))))
      : [h('li', { class: 'muted' }, 'Este mes no tiene cumpleaños todavía. Toca un día para agregar uno.')]));
  }

  /** Arranca la hoja hacia arriba, como en un calendario de pared. */
  function go(next) {
    const from = store.cursor.year * 12 + store.cursor.month;
    const to = next.year * 12 + next.month;
    if (from === to || next.year < 1900 || next.year > 2200) return;
    const old = wall.querySelector('.sheet');
    const moving = old.cloneNode(true);
    moving.inert = true;
    moving.classList.add('flying');
    store.cursor = next;
    draw();
    if (reducedMotion()) return;
    const forward = to > from;
    const page = forward ? moving : wall.querySelector('.sheet');
    if (forward) wall.append(moving);
    const frames = [
      { transform: 'rotateX(0) rotateZ(0)', opacity: 1 },
      { transform: 'rotateX(50deg) rotateZ(.6deg)', opacity: 1, offset: 0.55 },
      { transform: 'rotateX(96deg) rotateZ(1.5deg)', opacity: 0 },
    ];
    page.animate(frames, { duration: 480, easing: 'cubic-bezier(.45,.05,.4,1)', direction: forward ? 'normal' : 'reverse' })
      .finished.then(() => moving.remove(), () => moving.remove());
  }

  const onKey = (e) => {
    if (e.target.closest('input, select, textarea, dialog') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') go(shiftMonth(store.cursor, -1));
    if (e.key === 'ArrowRight') go(shiftMonth(store.cursor, 1));
  };
  document.addEventListener('keydown', onKey);

  root.append(
    h('div', { class: 'toolbar' },
      h('div', { class: 'pager' },
        h('button', { type: 'button', class: 'btn icon', 'aria-label': 'Mes anterior', onclick: () => go(shiftMonth(store.cursor, -1)) }, '←'),
        month, year,
        h('button', { type: 'button', class: 'btn icon', 'aria-label': 'Mes siguiente', onclick: () => go(shiftMonth(store.cursor, 1)) }, '→')),
      h('button', { type: 'button', class: 'btn', onclick: () => go({ year: today().getUTCFullYear(), month: today().getUTCMonth() + 1 }) }, 'Hoy'),
      h('span', { class: 'spacer' }),
      h('a', { class: 'btn', href: '#imprimir' }, 'Imprimir'),
      h('button', { type: 'button', class: 'btn primary', onclick: () => openPerson({}, draw) }, 'Agregar cumpleaños')),
    wall, list);
  draw();
  return () => document.removeEventListener('keydown', onKey);
}
