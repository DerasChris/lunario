// La hoja del calendario. Se usa igual en pantalla y en papel: todas las medidas
// son em, así que cambiar el tamaño de letra de la hoja la escala completa.
import { h } from './dom.js';
import { ageIn, celebrationDay, holidays, MONTHS, monthGrid, shiftMonth, WEEKDAYS } from './lib/dates.js';
import { litPath, monthPhases, PHASE_NAMES, phaseAt, phaseLabel } from './lib/moon.js';
import { saintOf } from './lib/saints.js';

export const SIZES = {
  letter: { label: 'Carta', w: 8.5, h: 11, hint: '8.5 × 11 pulgadas' },
  a4: { label: 'A4', w: 8.268, h: 11.693, hint: '210 × 297 mm' },
  tabloid: { label: 'Tabloide', w: 11, h: 17, hint: '11 × 17 pulgadas' },
  half: { label: '½ Oficina', w: 10, h: 15, hint: '10 × 15 pulgadas', shop: true },
  office: { label: 'Oficina', w: 15, h: 20, hint: '15 × 20 pulgadas', shop: true },
};

export function paperSize({ size, orientation }) {
  const { w, h: tall } = SIZES[size];
  return orientation === 'landscape' ? { w: tall, h: w } : { w, h: tall };
}

const moonIcon = (phase, label) =>
  h('svg', { viewBox: '-11 -11 22 22', class: 'moon', role: 'img', 'aria-label': label },
    h('circle', { r: 10, class: 'moon-dark' }), h('path', { d: litPath(phase), class: 'moon-lit' }), h('circle', { r: 10, class: 'moon-rim' }));

const byDay = (people, year, month) => {
  const map = new Map();
  for (const p of people) {
    if (p.month !== month) continue;
    const day = celebrationDay(p, year);
    map.set(day, [...(map.get(day) ?? []), p]);
  }
  return map;
};

const weekdayOrder = (start) => Array.from({ length: 7 }, (_, i) => (i + start) % 7);

function mini({ year, month }, weekStart) {
  return h('div', { class: 'mini', 'aria-hidden': 'true' },
    h('b', {}, `${MONTHS[month - 1]} ${year}`),
    h('div', { class: 'mini-grid' },
      weekdayOrder(weekStart).map((d) => h('i', {}, WEEKDAYS[d][0])),
      monthGrid(year, month, weekStart).map((d, i) => h('span', { class: (i + weekStart) % 7 === 0 ? 'red' : null }, d ?? ''))));
}

function sheetShell(print, kind, live) {
  const { w, h: tall } = paperSize(print);
  const style = { '--s-paper': print.paper, '--s-ink': print.ink, '--s-accent': print.accent };
  if (!live) Object.assign(style, { width: `${w}in`, height: `${tall}in`, 'font-size': `${Math.min(w / 66, tall / 51)}in` });
  return h('article', { class: `sheet ${kind} font-${print.font}${live ? ' live' : ''}`, style });
}

/**
 * Hoja de un mes.
 * live: { onDay, onPerson, today } la vuelve interactiva y adaptable a la pantalla.
 */
export function monthSheet({ year, month, people, print, timeZone, live }) {
  const sheet = sheetShell(print, 'month', live);
  const births = byDay(people, year, month);
  const feasts = holidays(year, month, print.holidays);
  const phases = monthPhases(year, month, timeZone);
  const cells = monthGrid(year, month, print.weekStart);
  const clock = new Intl.DateTimeFormat('es', { timeZone, hour: 'numeric', minute: '2-digit', hour12: true });

  const cell = (day, i) => {
    if (!day) return h('div', { class: 'cell vacant' });
    const list = births.get(day) ?? [];
    const red = (i + print.weekStart) % 7 === 0 || feasts.has(day);
    const main = phases.find((p) => p.day === day);
    let moon = null;
    if (print.moon !== 'off' && main) moon = moonIcon(main.quarter / 4, PHASE_NAMES[main.quarter]);
    else if (print.moon === 'daily') {
      const phase = phaseAt(new Date(Date.UTC(year, month - 1, day, 18)));
      moon = moonIcon(phase, phaseLabel(phase));
      moon.classList.add('small');
    }
    const note = feasts.get(day) ?? (print.saints ? saintOf(month, day) : null);
    const isToday = live?.today && live.today.getTime() === Date.UTC(year, month - 1, day);
    const shown = list.length > 8 ? list.slice(0, 7) : list;
    const name = (p) => {
      const age = print.ages && ageIn(p, year);
      const text = [h('span', { class: 'who' }, p.name), age ? h('span', { class: 'age' }, ` ${age}`) : null];
      const attrs = { class: 'name', style: { '--c': p.color }, title: p.name };
      return live ? h('button', { ...attrs, type: 'button', onclick: () => live.onPerson(p) }, text) : h('div', attrs, text);
    };
    return h('div', { class: `cell${red ? ' red' : ''}${isToday ? ' today' : ''}${list.length ? ' has' : ''}`, 'data-n': Math.min(list.length, 5) },
      h('div', { class: 'cell-top' },
        live
          ? h('button', { type: 'button', class: 'num', onclick: () => live.onDay(day), 'aria-label': `Agregar cumpleaños el ${day} de ${MONTHS[month - 1].toLowerCase()}` }, String(day))
          : h('span', { class: 'num' }, String(day)),
        moon),
      h('div', { class: 'names' }, shown.map(name), list.length > 8 && h('div', { class: 'more' }, `y ${list.length - 7} más`)),
      note && h('div', { class: 'note' }, note));
  };

  sheet.append(
    h('header', { class: 'sheet-head' },
      print.minis ? mini(shiftMonth({ year, month }, -1), print.weekStart) : h('span'),
      h('div', { class: 'sheet-title' },
        print.title && h('p', { class: 'custom-title' }, print.title),
        h('h2', {}, MONTHS[month - 1], ' ', h('em', {}, String(year)))),
      print.minis ? mini(shiftMonth({ year, month }, 1), print.weekStart) : h('span')),
    h('div', { class: 'weekdays' }, weekdayOrder(print.weekStart).map((d) =>
      h('span', { class: d === 0 ? 'red' : null }, WEEKDAYS[d].slice(0, 3), h('span', { class: 'rest' }, WEEKDAYS[d].slice(3))))),
    h('div', { class: 'grid', style: { '--rows': cells.length / 7 }, 'data-rows': cells.length / 7 }, cells.map(cell)),
    h('footer', { class: 'sheet-foot' },
      print.moon !== 'off' && h('div', { class: 'phases' }, phases.map((p) =>
        h('span', {}, moonIcon(p.quarter / 4, ''), `${PHASE_NAMES[p.quarter]}: ${p.day}, ${clock.format(p.time)}`))),
      print.footer && h('p', { class: 'custom-footer' }, print.footer)));
  return sheet;
}

/** Los doce meses en una sola hoja, con la lista de cumpleaños bajo cada uno. */
export function yearSheet({ year, people, print, timeZone }) {
  const sheet = sheetShell(print, `year ${print.orientation}`);
  sheet.append(
    h('header', { class: 'sheet-title' }, print.title && h('p', { class: 'custom-title' }, print.title), h('h2', {}, h('em', {}, String(year)))),
    h('div', { class: 'months' }, MONTHS.map((label, i) => {
      const month = i + 1;
      const births = byDay(people, year, month);
      const feasts = holidays(year, month, print.holidays);
      const entries = [...births].sort((a, b) => a[0] - b[0]).flatMap(([day, list]) => list.map((p) => ({ day, p })));
      return h('section', { class: 'ymonth' },
        h('h3', {}, label),
        h('div', { class: 'mini-grid' },
          weekdayOrder(print.weekStart).map((d) => h('i', {}, WEEKDAYS[d][0])),
          monthGrid(year, month, print.weekStart).map((d, j) => {
            const who = births.get(d);
            const red = (j + print.weekStart) % 7 === 0 || feasts.has(d);
            return h('span', { class: `${red ? 'red' : ''}${who ? ' hit' : ''}`, style: who && { '--c': who[0].color } }, d ?? '');
          })),
        print.moon !== 'off' && h('div', { class: 'phases' }, monthPhases(year, month, timeZone).map((p) =>
          h('span', {}, moonIcon(p.quarter / 4, PHASE_NAMES[p.quarter]), String(p.day)))),
        h('ul', { class: entries.length > 6 ? 'dense' : null }, (entries.length > 12 ? entries.slice(0, 11) : entries).map(({ day, p }) =>
          h('li', { style: { '--c': p.color } }, h('b', {}, String(day)), ` ${p.name}`)),
          entries.length > 12 && h('li', {}, `y ${entries.length - 11} más`)));
    })),
    h('footer', { class: 'sheet-foot' }, print.footer && h('p', { class: 'custom-footer' }, print.footer)));
  return sheet;
}
