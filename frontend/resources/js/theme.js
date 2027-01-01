export const THEMES = [
  ['Almanaque', { paper: '#f3f5fa', ink: '#1d2b7c', accent: '#d3202b', sky: '#0e1642' }],
  ['Flamenco', { paper: '#fdf1f4', ink: '#2a2140', accent: '#c92f68', sky: '#231a3a' }],
  ['Jacaranda', { paper: '#f5f2fb', ink: '#43297a', accent: '#a13fc0', sky: '#21123f' }],
  ['Cafetal', { paper: '#f0f5ef', ink: '#1f4a35', accent: '#c4472b', sky: '#0c2a1f' }],
  ['Pacífico', { paper: '#eef6f8', ink: '#0f4657', accent: '#cf4a1f', sky: '#062a38' }],
  ['Medianoche', { paper: '#12172e', ink: '#e6eafc', accent: '#ff8a76', sky: '#070a1c' }],
];

export const PERSON_COLORS = ['#d3202b', '#c92f68', '#8b36b5', '#3a49c4', '#0e7490', '#1c7a48', '#a85a00', '#5b4a42'];

const channel = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** Blanco o casi negro: el que mejor se lea encima del color. */
export const readableOn = (hex) => (luminance(hex) > 0.25 ? '#111426' : '#ffffff');
export const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

export function applyTheme(theme) {
  const root = document.documentElement;
  for (const key of ['paper', 'ink', 'accent', 'sky']) root.style.setProperty(`--${key}`, theme[key]);
  root.style.setProperty('--on-accent', readableOn(theme.accent));
  root.style.setProperty('--on-sky', readableOn(theme.sky));
  root.style.colorScheme = luminance(theme.paper) < 0.2 ? 'dark' : 'light';
}
