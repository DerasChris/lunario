import { h } from '../dom.js';
import { longDate, nextBirthday } from '../lib/dates.js';
import { CATEGORIES, openPerson } from '../person-dialog.js';
import { store, today } from '../store.js';

const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function peopleView(root) {
  const list = h('ul', { class: 'people' });
  const count = h('p', { class: 'muted' });
  const search = h('input', { type: 'search', placeholder: 'Buscar por nombre', 'aria-label': 'Buscar por nombre', oninput: draw });
  const group = h('select', { 'aria-label': 'Grupo', onchange: draw }, h('option', { value: '' }, 'Todos los grupos'),
    Object.entries(CATEGORIES).map(([v, l]) => h('option', { value: v }, l)));

  function draw() {
    const now = today();
    const found = store.people
      .filter((p) => plain(p.name).includes(plain(search.value)) && (!group.value || p.category === group.value))
      .map((p) => ({ p, next: nextBirthday(p, now) }))
      .sort((a, b) => a.next.days - b.next.days);
    count.textContent = store.people.length === 1 ? '1 persona' : `${store.people.length} personas`;
    list.replaceChildren(...(found.length ? found.map(({ p, next }) =>
      h('li', {}, h('button', { type: 'button', onclick: () => openPerson(p, draw) },
        h('span', { class: 'dot', style: { '--c': p.color } }),
        h('span', { class: 'grow' }, h('b', {}, p.name), h('small', {}, [CATEGORIES[p.category], p.notes].filter(Boolean).join(' · '))),
        h('span', { class: 'when' }, longDate(next.date), h('small', {}, [next.days === 0 ? 'hoy' : next.days === 1 ? 'mañana' : `en ${next.days} días`, next.age && `cumple ${next.age}`].filter(Boolean).join(' · '))))))
      : [h('li', { class: 'empty' }, store.people.length ? 'Nadie coincide con esa búsqueda.' : 'Todavía no hay nadie. Agrega el primer cumpleaños y aparecerá en el calendario.')]));
  }

  root.append(
    h('div', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Personas'), count),
      h('button', { type: 'button', class: 'btn primary', onclick: () => openPerson({}, draw) }, 'Agregar cumpleaños')),
    h('div', { class: 'filters' }, search, group), list);
  draw();
}
