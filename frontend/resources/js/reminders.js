import { h, toast } from './dom.js';
import { activeReminders, longDate } from './lib/dates.js';
import { openPerson } from './person-dialog.js';
import { api, store, today } from './store.js';

const current = () => activeReminders(store.people, store.settings.reminders.daysBefore, today(), store.seen);
const changed = () => document.dispatchEvent(new Event('reminders'));
const when = (days) => (days === 0 ? 'Hoy' : days === 1 ? 'Mañana' : `En ${days} días`);

async function markSeen({ p, date, lead }) {
  const item = { personId: p.id, date, lead };
  store.seen = [...store.seen, item];
  changed();
  try {
    await api('POST', 'reminders/seen', item);
  } catch (err) {
    store.seen = store.seen.filter((s) => s !== item);
    changed();
    toast(err.message);
  }
}

/** Lista viva de recordatorios. La usan la campana y la página de inicio. */
export function reminderItems() {
  return current().map((item) => {
    const { p, next } = item;
    return h('li', { style: { '--c': p.color } },
      h('div', { class: 'grow' },
        h('b', {}, `${when(next.days)}: ${p.name}`),
        h('small', {}, [longDate(next.date), next.age && `cumple ${next.age}`, p.notes].filter(Boolean).join(' · '))),
      h('button', { type: 'button', class: 'btn', onclick: () => openPerson(p, () => {}) }, 'Ver'),
      h('button', { type: 'button', class: 'btn', onclick: () => markSeen(item) }, 'Listo'));
  });
}

export function setupBell() {
  const bell = document.getElementById('bell');
  const panel = document.getElementById('reminders');
  const badge = bell.querySelector('.badge');
  const draw = () => {
    const items = reminderItems();
    badge.textContent = items.length;
    badge.hidden = !items.length;
    bell.setAttribute('aria-label', items.length ? `Recordatorios: ${items.length} pendientes` : 'Recordatorios');
    panel.replaceChildren(
      h('h2', {}, 'Recordatorios'),
      items.length ? h('ul', { class: 'reminders' }, items)
        : h('p', { class: 'muted' }, 'Nada pendiente. Aquí aparecerán los cumpleaños cuando se acerquen.'),
      h('a', { href: '#ajustes', onclick: () => panel.hidePopover() }, 'Elegir cuándo y cómo avisarme'));
  };
  document.addEventListener('reminders', draw);
  // Al volver a la pestaña puede haber cambiado el día.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) draw(); });
  draw();
}
