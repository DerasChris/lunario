// Fases de la Luna según Jean Meeus, «Astronomical Algorithms», cap. 49.
// Precisión de un par de minutos para cualquier año entre 1900 y 2200.
const rad = Math.PI / 180;
const sin = (deg) => Math.sin(deg * rad);
const cos = (deg) => Math.cos(deg * rad);

export const PHASE_NAMES = ['Luna nueva', 'Cuarto creciente', 'Luna llena', 'Cuarto menguante'];

/** Instante de una fase. k entero = luna nueva; +0.25, +0.5 y +0.75, las demás. */
function phaseTime(k) {
  const T = k / 1236.85;
  const quarter = Math.round((((k % 1) + 1) % 1) * 4) % 4;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const M = 2.5534 + 29.1053567 * k - 0.0000014 * T * T;
  const Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T * T;
  const F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T;
  const Om = 124.7746 - 1.56375588 * k + 0.0020672 * T * T;
  let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T;

  if (quarter === 0 || quarter === 2) {
    const c = quarter === 0
      ? [-0.4072, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208]
      : [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209];
    jde += c[0] * sin(Mp) + c[1] * E * sin(M) + c[2] * sin(2 * Mp) + c[3] * sin(2 * F)
      + c[4] * E * sin(Mp - M) + c[5] * E * sin(Mp + M) + c[6] * E * E * sin(2 * M)
      - 0.00111 * sin(Mp - 2 * F) - 0.00057 * sin(Mp + 2 * F) + 0.00056 * E * sin(2 * Mp + M)
      - 0.00042 * sin(3 * Mp) + 0.00042 * E * sin(M + 2 * F) + 0.00038 * E * sin(M - 2 * F)
      - 0.00024 * E * sin(2 * Mp - M) - 0.00017 * sin(Om);
  } else {
    jde += -0.62801 * sin(Mp) + 0.17172 * E * sin(M) - 0.01183 * E * sin(Mp + M) + 0.00862 * sin(2 * Mp)
      + 0.00804 * sin(2 * F) + 0.00454 * E * sin(Mp - M) + 0.00204 * E * E * sin(2 * M)
      - 0.0018 * sin(Mp - 2 * F) - 0.0007 * sin(Mp + 2 * F) - 0.0004 * sin(3 * Mp)
      - 0.00034 * E * sin(2 * Mp - M) + 0.00032 * E * sin(M + 2 * F) + 0.00032 * E * sin(M - 2 * F)
      - 0.00028 * E * E * sin(Mp + 2 * M) + 0.00027 * E * sin(2 * Mp + M) - 0.00017 * sin(Om);
    const W = 0.00306 - 0.00038 * E * cos(M) + 0.00026 * cos(Mp) - 0.00002 * cos(Mp - M)
      + 0.00002 * cos(Mp + M) + 0.00002 * cos(2 * F);
    jde += quarter === 1 ? W : -W;
  }
  jde += 0.000325 * sin(299.77 + 0.107408 * k - 0.009173 * T * T);

  const year = 2000 + k / 12.3685;
  const t = year - 2000;
  const deltaT = 62.92 + 0.32217 * t + 0.005589 * t * t; // segundos entre tiempo dinámico y UTC
  return { time: new Date((jde - 2440587.5) * 86_400_000 - deltaT * 1000), quarter };
}

const cache = new Map();

/** Todas las fases que tocan un año, con margen a ambos lados. */
export function phasesAround(year) {
  if (!cache.has(year)) {
    const k0 = Math.floor((year - 2000) * 12.3685) - 2;
    cache.set(year, Array.from({ length: 17 * 4 }, (_, i) => phaseTime(k0 + i / 4)));
  }
  return cache.get(year);
}

/** Fases principales de un mes en la zona horaria indicada: [{ day, quarter, time }]. */
export function monthPhases(year, month, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric' });
  return phasesAround(year).flatMap((p) => {
    const parts = Object.fromEntries(fmt.formatToParts(p.time).map((x) => [x.type, Number(x.value)]));
    return parts.year === year && parts.month === month ? [{ ...p, day: parts.day }] : [];
  });
}

/** Fase continua: 0 nueva, 0.25 creciente, 0.5 llena, 0.75 menguante. */
export function phaseAt(date) {
  const list = phasesAround(date.getUTCFullYear());
  const i = list.findIndex((p) => p.time > date) - 1;
  const [a, b] = [list[i], list[i + 1]];
  return (a.quarter / 4 + (0.25 * (date - a.time)) / (b.time - a.time)) % 1;
}

export const illumination = (phase) => (1 - Math.cos(phase * 2 * Math.PI)) / 2;

export function phaseLabel(phase) {
  const names = ['Luna nueva', 'Luna creciente', 'Cuarto creciente', 'Gibosa creciente', 'Luna llena', 'Gibosa menguante', 'Cuarto menguante', 'Luna menguante'];
  return names[Math.round(phase * 8) % 8];
}

/** Contorno SVG de la parte iluminada en un círculo de radio 10 centrado en 0,0. */
export function litPath(phase) {
  const waxing = phase <= 0.5;
  const rx = Math.abs(Math.cos(phase * 2 * Math.PI)) * 10;
  const gibbous = illumination(phase) > 0.5;
  return `M0 -10 A10 10 0 0 ${waxing ? 1 : 0} 0 10 A${rx.toFixed(2)} 10 0 0 ${waxing === gibbous ? 1 : 0} 0 -10Z`;
}
