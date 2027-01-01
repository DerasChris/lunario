import { h } from './dom.js';
import { registerWorker } from './push.js';
import { setupBell } from './reminders.js';
import { load, store } from './store.js';
import { applyTheme } from './theme.js';
import { calendarView } from './views/calendar.js';
import { homeView } from './views/home.js';
import { peopleView } from './views/people.js';
import { printView } from './views/print.js';
import { settingsView } from './views/settings.js';

const views = { inicio: homeView, calendario: calendarView, personas: peopleView, imprimir: printView, ajustes: settingsView };
const root = document.getElementById('view');
let cleanup = null;

function render() {
  const name = location.hash.slice(1) in views ? location.hash.slice(1) : 'inicio';
  cleanup?.();
  for (const a of document.querySelectorAll('.topbar nav a')) {
    if (a.hash === `#${name}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  root.className = `view-${name}`;
  root.replaceChildren();
  cleanup = views[name](root) ?? null;
  scrollTo(0, 0);
}

try {
  await load();
  applyTheme(store.settings.theme);
  addEventListener('hashchange', render);
  render();
  setupBell();
  registerWorker();
} catch (err) {
  root.replaceChildren(h('div', { class: 'empty' }, h('p', {}, err.message),
    h('button', { class: 'btn primary', onclick: () => location.reload() }, 'Reintentar')));
}
