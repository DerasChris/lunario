import { colorField, h, toast, toggle } from '../dom.js';
import { api, patchSettings, store } from '../store.js';
import { applyTheme, contrast, THEMES } from '../theme.js';

const LEADS = [[0, 'El mismo día'], [1, '1 día antes'], [3, '3 días antes'], [7, '1 semana antes'], [14, '2 semanas antes'], [30, '1 mes antes']];

export function settingsView(root) {
  const colors = h('div', { class: 'stack' });
  const warning = h('p', { class: 'form-error', hidden: true }, 'El texto se lee poco sobre ese fondo. Prueba con colores más distintos entre sí.');

  function setTheme(changes, redraw) {
    patchSettings('theme', changes);
    applyTheme(store.settings.theme);
    warning.hidden = contrast(store.settings.theme.ink, store.settings.theme.paper) >= 4.5;
    if (redraw) drawColors();
  }
  function drawColors() {
    const t = store.settings.theme;
    colors.replaceChildren(
      h('div', { class: 'theme-row big' }, THEMES.map(([name, x]) =>
        h('button', {
          type: 'button', class: 'theme-chip', 'aria-pressed': String(Object.keys(x).every((k) => x[k] === t[k])),
          style: { '--a': x.ink, '--b': x.accent, '--p': x.paper }, onclick: () => setTheme(x, true),
        }, name))),
      h('div', { class: 'row' },
        colorField('Fondo', t.paper, (v) => setTheme({ paper: v })),
        colorField('Texto', t.ink, (v) => setTheme({ ink: v })),
        colorField('Acento', t.accent, (v) => setTheme({ accent: v })),
        colorField('Cielo', t.sky, (v) => setTheme({ sky: v }))),
      warning);
  }
  drawColors();

  const r = () => store.settings.reminders;
  const zones = Intl.supportedValuesOf('timeZone');
  if (!zones.includes(r().timezone)) zones.unshift(r().timezone);
  const reminders = h('div', { class: 'stack' },
    !store.user.mailEnabled && h('p', { class: 'notice' }, 'El servidor todavía no puede enviar correos. Cuando completes los datos SMTP en el archivo .env, los avisos empezarán a salir con estos ajustes.'),
    toggle(`Enviarme correos a ${store.user.email}`, r().email, (v) => patchSettings('reminders', { email: v })),
    h('fieldset', {}, h('legend', {}, 'Cuándo avisar'), h('div', { class: 'checks' }, LEADS.map(([d, label]) =>
      toggle(label, r().daysBefore.includes(d), (on) =>
        patchSettings('reminders', { daysBefore: on ? [...r().daysBefore, d].sort((a, b) => a - b) : r().daysBefore.filter((x) => x !== d) }))))),
    h('div', { class: 'row' },
      h('label', {}, 'A partir de las', h('select', { onchange: (e) => patchSettings('reminders', { hour: Number(e.target.value) }) },
        Array.from({ length: 24 }, (_, i) => h('option', { value: String(i), selected: i === r().hour }, `${i % 12 || 12}:00 ${i < 12 ? 'a. m.' : 'p. m.'}`)))),
      h('label', {}, 'Zona horaria', h('select', { onchange: (e) => patchSettings('reminders', { timezone: e.target.value }) },
        zones.map((z) => h('option', { value: z, selected: z === r().timezone }, z.replaceAll('_', ' ')))))),
    store.user.mailEnabled && h('button', { type: 'button', class: 'btn start', onclick: async (e) => {
      e.target.disabled = true;
      try { await api('POST', 'reminders/test', {}); toast('Correo de prueba enviado'); } catch (err) { toast(err.message); } finally { e.target.disabled = false; }
    } }, 'Enviar correo de prueba'));

  const url = h('input', { readonly: true, 'aria-label': 'Enlace del calendario', onfocus: (e) => e.target.select() });
  const showUrl = () => { url.value = `${location.origin}/calendario/${store.user.feedToken}.ics`; };
  showUrl();
  const feed = h('div', { class: 'stack' },
    h('p', {}, 'Agrega este enlace en Google Calendar («Desde URL») o en el calendario del iPhone («Suscripción»). Los cumpleaños nuevos aparecerán solos.'),
    h('div', { class: 'row' }, url, h('button', { type: 'button', class: 'btn', onclick: async () => {
      try { await navigator.clipboard.writeText(url.value); toast('Enlace copiado'); } catch { url.select(); toast('Copia el enlace seleccionado'); }
    } }, 'Copiar')),
    h('p', { class: 'muted' }, 'Quien tenga el enlace puede ver los cumpleaños. Si lo compartiste por error, crea uno nuevo y el anterior dejará de funcionar. ',
      h('button', { type: 'button', class: 'link', onclick: async () => {
        try { store.user.feedToken = (await api('POST', 'feed/rotate', {})).feedToken; showUrl(); toast('Enlace nuevo creado'); } catch (err) { toast(err.message); }
      } }, 'Crear enlace nuevo')));

  const section = (title, body) => h('section', { class: 'setting' }, h('h2', {}, title), body);
  root.append(h('div', { class: 'page-head' }, h('h1', {}, 'Ajustes')),
    section('Colores', colors), section('Avisos', reminders), section('En tu teléfono', feed),
    section('Sesión', h('div', { class: 'stack' }, h('p', {}, `Entraste como ${store.user.name}.`),
      h('div', {}, h('button', { type: 'submit', form: 'logout', class: 'btn' }, 'Cerrar sesión')))));
}
