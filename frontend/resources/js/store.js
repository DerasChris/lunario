import { toast } from './dom.js';
import { todayIn } from './lib/dates.js';

export const store = { user: null, people: [], seen: [], settings: null, cursor: { year: 2027, month: 1 } };
export const today = () => todayIn(store.settings.reminders.timezone);

export async function api(method, path, body) {
  let res;
  try {
    res = await fetch(`/api/${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]').content,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('No hay conexión. Revisa tu internet e intenta de nuevo.');
  }
  // 419: el formulario caducó; 401: la sesión terminó.
  if (res.status === 401 || res.status === 419) { location.href = '/entrar'; return new Promise(() => {}); }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || 'Algo falló. Intenta de nuevo.');
  return data;
}

export async function load() {
  const { settings, people, seen, ...user } = await api('GET', 'me');
  Object.assign(store, { user, people, seen, settings });
  const t = today();
  store.cursor = { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1 };
}

export async function savePerson(person) {
  const { id, ...data } = person;
  const saved = await api(id ? 'PUT' : 'POST', id ? `people/${id}` : 'people', data);
  store.people = [...store.people.filter((p) => p.id !== saved.id), saved]
    .sort((a, b) => a.month - b.month || a.day - b.day || a.name.localeCompare(b.name, 'es'));
  return saved;
}

export async function removePerson(id) {
  await api('DELETE', `people/${id}`);
  store.people = store.people.filter((p) => p.id !== id);
}

let timer;
let pending = null;

const flush = async () => {
  if (!pending) return;
  const body = pending;
  pending = null;
  try { await api('PUT', 'settings', body); } catch (err) { toast(err.message); }
};

/** Aplica un cambio al instante y lo guarda cuando dejas de mover controles. */
export function patchSettings(section, changes) {
  store.settings = { ...store.settings, [section]: { ...store.settings[section], ...changes } };
  pending = store.settings;
  clearTimeout(timer);
  timer = setTimeout(flush, 500);
}

document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(timer); flush(); } });
