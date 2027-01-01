import { colorField, h, segmented, toggle } from '../dom.js';
import { MONTHS } from '../lib/dates.js';
import { monthSheet, paperSize, SIZES, yearSheet } from '../sheet.js';
import { patchSettings, store } from '../store.js';
import { THEMES } from '../theme.js';

let scope = 'month'; // month | all | year

export function printView(root) {
  const stage = h('div', { class: 'stage' });
  const info = h('p', { class: 'muted' });
  const controls = h('div', { class: 'controls' });
  const print = () => store.settings.print;
  const set = (changes, redraw = false) => { patchSettings('print', changes); if (redraw) drawControls(); drawPreview(); };

  const shared = () => ({ people: store.people, print: print(), timeZone: store.settings.reminders.timezone, year: store.cursor.year });
  const sheets = () => {
    if (scope === 'year') return [yearSheet(shared())];
    if (scope === 'all') return MONTHS.map((_, i) => monthSheet({ ...shared(), month: i + 1 }));
    return [monthSheet({ ...shared(), month: store.cursor.month })];
  };

  function drawPreview() {
    const { w, h: tall } = paperSize(print());
    const available = stage.clientWidth - 2;
    const scale = Math.min(available / (w * 96), scope === 'all' ? 0.42 : 1, Math.max(360, innerHeight - 200) / (tall * 96));
    stage.replaceChildren(...sheets().map((s) => {
      s.style.transform = `scale(${scale})`;
      return h('div', { class: 'frame', style: { width: `${w * 96 * scale}px`, height: `${tall * 96 * scale}px` } }, s);
    }));
    const size = SIZES[print().size];
    info.textContent = `${scope === 'all' ? '12 hojas' : '1 hoja'} de ${size.hint}. En la ventana de impresión elige ese papel, márgenes «Ninguno» y activa los gráficos de fondo.`
      + (size.shop ? ' Para este tamaño, guarda el PDF y llévalo a una imprenta.' : '');
  }

  function doPrint() {
    const { w, h: tall } = paperSize(print());
    const target = document.getElementById('print-root');
    const style = h('style', {}, `@page { size: ${w}in ${tall}in; margin: 0 }`);
    target.replaceChildren(...sheets());
    document.head.append(style);
    addEventListener('afterprint', () => { style.remove(); target.replaceChildren(); }, { once: true });
    document.fonts.ready.then(() => window.print());
  }

  const text = (label, key, max, placeholder) => h('label', {}, label,
    h('input', { value: print()[key], maxlength: max, placeholder, oninput: (e) => set({ [key]: e.target.value }) }));
  const group = (title, ...body) => h('section', { class: 'stack' }, h('h2', {}, title), body);

  function drawControls() {
    const p = print();
    controls.replaceChildren(
      group('Qué imprimir',
        segmented('scope', [['month', 'Un mes'], ['all', 'Los 12 meses'], ['year', 'Año en una hoja']], scope, (v) => { scope = v; drawControls(); drawPreview(); }),
        h('div', { class: 'row' },
          scope === 'month' && h('select', { 'aria-label': 'Mes', onchange: (e) => { store.cursor.month = Number(e.target.value); drawPreview(); } },
            MONTHS.map((m, i) => h('option', { value: String(i + 1), selected: i + 1 === store.cursor.month }, m))),
          h('input', { type: 'number', min: 1900, max: 2200, value: store.cursor.year, 'aria-label': 'Año', onchange: (e) => {
            const y = Number(e.target.value);
            if (y >= 1900 && y <= 2200) { store.cursor.year = y; drawPreview(); } else e.target.value = store.cursor.year;
          } }))),
      group('Papel',
        h('select', { 'aria-label': 'Tamaño', onchange: (e) => set({ size: e.target.value }) },
          Object.entries(SIZES).map(([k, s]) => h('option', { value: k, selected: k === p.size }, `${s.label} · ${s.hint}`))),
        segmented('orientation', [['landscape', 'Horizontal'], ['portrait', 'Vertical']], p.orientation, (v) => set({ orientation: v }))),
      group('Colores',
        h('div', { class: 'theme-row' }, THEMES.filter(([, t]) => t.paper !== '#12172e').map(([name, t]) =>
          h('button', { type: 'button', class: 'theme-chip', style: { '--a': t.ink, '--b': t.accent }, onclick: () => set({ ink: t.ink, accent: t.accent }, true) }, name))),
        h('div', { class: 'row' },
          colorField('Números', p.ink, (v) => set({ ink: v })),
          colorField('Domingos', p.accent, (v) => set({ accent: v })),
          colorField('Papel', p.paper, (v) => set({ paper: v })))),
      group('Letra', segmented('font', [['almanaque', 'Almanaque'], ['redonda', 'Redonda'], ['manuscrita', 'Manuscrita']], p.font, (v) => set({ font: v }))),
      group('Luna', segmented('moon', [['phases', 'Fases'], ['daily', 'Cada día'], ['off', 'Sin luna']], p.moon, (v) => set({ moon: v }))),
      group('Detalles',
        toggle('Santoral', p.saints, (v) => set({ saints: v })),
        toggle('Feriados de El Salvador', p.holidays === 'sv', (v) => set({ holidays: v ? 'sv' : 'none' })),
        toggle('Edad que cumplen', p.ages, (v) => set({ ages: v })),
        toggle('Mes anterior y siguiente', p.minis, (v) => set({ minis: v })),
        toggle('La semana empieza en lunes', p.weekStart === 1, (v) => set({ weekStart: v ? 1 : 0 }))),
      group('Textos',
        text('Título', 'title', 60, 'Familia, negocio…'),
        text('Frase al pie', 'footer', 140, 'Una frase para el año')));
  }

  root.append(
    h('aside', { class: 'print-side' },
      h('div', { class: 'page-head' }, h('h1', {}, 'Imprimir')),
      controls,
      h('div', { class: 'print-cta' }, h('button', { type: 'button', class: 'btn primary', onclick: doPrint }, 'Imprimir o guardar PDF'))),
    h('div', { class: 'print-main' }, info, stage));
  drawControls();
  drawPreview();
  addEventListener('resize', drawPreview);
  return () => removeEventListener('resize', drawPreview);
}
