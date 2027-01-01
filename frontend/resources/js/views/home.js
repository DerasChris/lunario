import { h, reducedMotion } from '../dom.js';
import { addDays, dayOfYear, longDate, MONTHS, nextBirthday } from '../lib/dates.js';
import { illumination, phaseAt, phaseLabel } from '../lib/moon.js';
import { openPerson } from '../person-dialog.js';
import { reminderItems } from '../reminders.js';
import { store, today } from '../store.js';

const names = (list) => new Intl.ListFormat('es').format(list);

function headline(upcoming) {
  if (!upcoming.length) return ['Un año entero por llenar', 'Agrega a alguien y aparecerá en la órbita, en su día.'];
  const first = upcoming[0].next;
  const who = upcoming.filter((u) => u.next.days === first.days).map((u) => u.p.name);
  const shown = names(who.length > 3 ? [...who.slice(0, 2), `${who.length - 2} más`] : who);
  if (first.days === 0) return [`Hoy es el día de ${shown}`, 'Buen momento para llamar.'];
  if (first.days === 1) return [`Mañana es el día de ${shown}`, longDate(first.date)];
  return [`Faltan ${first.days} días para el cumpleaños de ${shown}`, longDate(first.date)];
}

function confetti(host) {
  if (reducedMotion()) return;
  const colors = ['var(--accent)', '#ffffff', '#ffd166', '#7cc6fe'];
  for (let i = 0; i < 70; i++) {
    const bit = h('i', { class: 'confetti', style: { left: `${Math.random() * 100}%`, background: colors[i % 4] } });
    host.append(bit);
    bit.animate([
      { transform: 'translateY(-20px) rotate(0)', opacity: 1 },
      { transform: `translate(${(Math.random() - 0.5) * 160}px, ${host.clientHeight}px) rotate(${Math.random() * 900}deg)`, opacity: 0.9 },
    ], { duration: 2200 + Math.random() * 2200, delay: Math.random() * 700, easing: 'cubic-bezier(.3,.2,.6,1)', fill: 'backwards' })
      .finished.then(() => bit.remove(), () => bit.remove());
  }
}

export function homeView(root) {
  const now = today();
  const year = now.getUTCFullYear();
  let scene = null;
  let gone = false;

  const caption = h('p', { class: 'sky-caption', 'aria-live': 'off' });
  const canvas = h('div', { class: 'sky-canvas' });
  const title = h('h1');
  const sub = h('p');
  const leaves = h('ul', { class: 'leaves' });
  const pending = h('ul', { class: 'reminders' });
  const pendingBox = h('section', { class: 'upcoming pending' }, h('h2', {}, 'Recordatorios'), pending);
  const drawReminders = () => { const items = reminderItems(); pending.replaceChildren(...items); pendingBox.hidden = !items.length; };
  const sky = h('section', { class: 'sky' }, canvas,
    h('div', { class: 'sky-text' }, title, sub,
      h('button', { type: 'button', class: 'btn primary', onclick: () => openPerson({ day: now.getUTCDate(), month: now.getUTCMonth() + 1 }, draw) }, 'Agregar cumpleaños')),
    caption);

  const showDay = (index) => {
    const date = addDays(new Date(Date.UTC(year, 0, 1, 18)), index);
    const phase = phaseAt(date);
    const day = date.getUTCDate();
    caption.replaceChildren(h('b', {}, `${day} ${MONTHS[date.getUTCMonth()].toLowerCase()}`), ` ${phaseLabel(phase)}, ${Math.round(illumination(phase) * 100)} % iluminada`);
    return phase;
  };

  function draw() {
    const upcoming = store.people.map((p) => ({ p, next: nextBirthday(p, now) })).sort((a, b) => a.next.days - b.next.days);
    const [big, small] = headline(upcoming);
    title.textContent = big;
    sub.textContent = small;
    leaves.replaceChildren(...upcoming.slice(0, 8).map(({ p, next }) => h('li', {},
      h('button', {
        type: 'button', class: 'leaf', onclick: () => openPerson(p, draw),
        onpointerenter: () => scene?.focus(p), onfocus: () => scene?.focus(p),
      },
      h('span', { class: 'leaf-month' }, MONTHS[next.date.getUTCMonth()]),
      h('span', { class: 'leaf-day' }, String(next.date.getUTCDate())),
      h('span', { class: 'leaf-name', style: { '--c': p.color } }, p.name),
      h('small', {}, [next.days === 0 ? 'hoy' : next.days === 1 ? 'mañana' : `en ${next.days} días`, next.age && `cumple ${next.age}`].filter(Boolean).join(' · '))))));
    scene?.setPeople(store.people);
  }

  root.append(sky, pendingBox, h('section', { class: 'upcoming' }, h('h2', {}, 'Lo que viene'), leaves));
  showDay(dayOfYear(now));
  draw();
  drawReminders();
  document.addEventListener('reminders', drawReminders);
  if (store.people.some((p) => nextBirthday(p, now).days === 0)) confetti(sky);

  // Three.js se descarga aparte: la página ya sirve aunque tarde o falle.
  import('../orbit.js')
    .then(({ createOrbit }) => {
      if (gone) return;
      scene = createOrbit(canvas, { year, todayIndex: dayOfYear(now), onDay: showDay, onPick: (p) => openPerson(p, draw) });
      scene.setPeople(store.people);
    })
    .catch((err) => { console.warn('Sin escena 3D:', err); sky.classList.add('no-3d'); });

  return () => { gone = true; document.removeEventListener('reminders', drawReminders); scene?.destroy(); };
}
