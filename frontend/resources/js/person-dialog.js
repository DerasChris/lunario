import { h, toast } from './dom.js';
import { daysInMonth, MONTHS } from './lib/dates.js';
import { removePerson, savePerson, store } from './store.js';
import { PERSON_COLORS } from './theme.js';

export const CATEGORIES = { amor: 'Amor', familia: 'Familia', amigos: 'Amigos', trabajo: 'Trabajo', otros: 'Otros' };

/** Abre el formulario. `draft` puede ser una persona guardada o solo una fecha. */
export function openPerson(draft, onDone) {
  const p = { name: '', day: 1, month: store.cursor.month, year: null, category: 'familia', color: PERSON_COLORS[store.people.length % PERSON_COLORS.length], notes: '', remind: true, ...draft };
  const error = h('p', { class: 'form-error', role: 'alert', hidden: true });
  const days = h('select', { name: 'day', 'aria-label': 'Día' });
  const fillDays = (month, selected) => days.replaceChildren(...Array.from({ length: daysInMonth(2000, month) }, (_, i) =>
    h('option', { value: String(i + 1), selected: i + 1 === selected }, String(i + 1))));
  fillDays(p.month, p.day);

  const colors = PERSON_COLORS.includes(p.color) ? PERSON_COLORS : [...PERSON_COLORS, p.color];
  const form = h('form', { class: 'stack', onsubmit: submit },
    h('h2', {}, p.id ? 'Editar cumpleaños' : 'Nuevo cumpleaños'),
    error,
    h('label', {}, 'Nombre', h('input', { name: 'name', value: p.name, required: true, maxlength: 80, autocomplete: 'off' })),
    h('fieldset', { class: 'date-row' }, h('legend', {}, 'Fecha'),
      days,
      h('select', { name: 'month', 'aria-label': 'Mes', onchange: (e) => fillDays(Number(e.target.value), Math.min(Number(days.value), daysInMonth(2000, Number(e.target.value)))) },
        MONTHS.map((m, i) => h('option', { value: String(i + 1), selected: i + 1 === p.month }, m))),
      h('input', { name: 'year', type: 'number', min: 1900, max: 2200, value: p.year ?? '', placeholder: 'Año (opcional)', 'aria-label': 'Año de nacimiento, opcional' })),
    h('label', {}, 'Grupo', h('select', { name: 'category' }, Object.entries(CATEGORIES).map(([v, l]) => h('option', { value: v, selected: v === p.category }, l)))),
    h('fieldset', {}, h('legend', {}, 'Color en el calendario'),
      h('div', { class: 'swatches' }, colors.map((c, i) =>
        h('label', { style: { '--c': c } }, h('input', { type: 'radio', name: 'color', value: c, checked: c === p.color, 'aria-label': `Color ${i + 1}` }))))),
    h('label', {}, 'Notas', h('textarea', { name: 'notes', maxlength: 500, rows: 2, value: p.notes, placeholder: 'Ideas de regalo, su pastel favorito…' })),
    h('label', { class: 'toggle' }, h('input', { type: 'checkbox', name: 'remind', checked: p.remind }), h('span', {}, 'Avisarme antes de la fecha')),
    h('div', { class: 'actions' },
      p.id && h('button', { type: 'button', class: 'btn ghost', onclick: remove }, 'Quitar'),
      h('span', { class: 'spacer' }),
      h('button', { type: 'button', class: 'btn', onclick: () => dialog.close() }, 'Cancelar'),
      h('button', { class: 'btn primary' }, 'Guardar')));
  const dialog = h('dialog', { class: 'dialog', onclose: () => dialog.remove() }, form);
  document.body.append(dialog);
  dialog.showModal();
  if (!p.id) form.elements.name.focus();

  const done = () => { onDone(); document.dispatchEvent(new Event('reminders')); };
  const fail = (err) => { error.textContent = err.message; error.hidden = false; };

  async function submit(e) {
    e.preventDefault();
    const f = form.elements;
    const button = form.querySelector('.primary');
    button.disabled = true;
    try {
      const saved = await savePerson({
        id: p.id, name: f.name.value, day: Number(f.day.value), month: Number(f.month.value), year: f.year.value ? Number(f.year.value) : null,
        category: f.category.value, color: f.color.value, notes: f.notes.value, remind: f.remind.checked,
      });
      dialog.close();
      toast(`${saved.name} ya está en el calendario`);
      done();
    } catch (err) { fail(err); } finally { button.disabled = false; }
  }

  async function remove() {
    try {
      await removePerson(p.id);
      dialog.close();
      done();
      const { id, ...copy } = p;
      toast(`Quitaste a ${p.name}`, {
        label: 'Deshacer',
        run: () => savePerson(copy).then(done, (err) => toast(err.message)),
      });
    } catch (err) { fail(err); }
  }
}
