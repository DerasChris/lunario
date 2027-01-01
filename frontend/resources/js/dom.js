/** Crea un elemento. Todo texto entra como texto, nunca como HTML. */
export function h(tag, props = {}, ...children) {
  const svg = ['svg', 'path', 'circle', 'g'].includes(tag);
  const el = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'style') for (const [p, v] of Object.entries(value)) el.style.setProperty(p, v);
    else if (key === 'value' || key === 'checked' || key === 'selected') el[key] = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

export function toast(message, action) {
  const el = h('div', { class: 'toast' }, h('span', {}, message),
    action && h('button', { type: 'button', onclick: () => { el.remove(); action.run(); } }, action.label));
  document.getElementById('toasts').append(el);
  setTimeout(() => el.remove(), action ? 8000 : 4000);
}

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Grupo de opciones excluyentes con botones de radio reales. */
export function segmented(name, options, value, onchange) {
  return h('div', { class: 'segmented', role: 'radiogroup' }, options.map(([v, label]) =>
    h('label', {}, h('input', { type: 'radio', name, checked: v === value, onchange: () => onchange(v) }), h('span', {}, label))));
}

export const toggle = (label, checked, onchange) =>
  h('label', { class: 'toggle' }, h('input', { type: 'checkbox', checked, onchange: (e) => onchange(e.target.checked) }), h('span', {}, label));

export const colorField = (label, value, oninput) =>
  h('label', { class: 'color-field' }, h('input', { type: 'color', value, oninput: (e) => oninput(e.target.value) }), h('span', {}, label));
