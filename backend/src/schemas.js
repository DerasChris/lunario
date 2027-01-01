import { z } from 'zod';

const hex = z.string().regex(/^#[0-9a-f]{6}$/i, 'Color inválido');
const timezone = z.string().max(64).refine((tz) => {
  try { new Intl.DateTimeFormat('es', { timeZone: tz }); return true; } catch { return false; }
}, 'Zona horaria inválida');

const email = z.string().trim().toLowerCase().max(190).pipe(z.email('Ese correo no parece válido'));

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Escribe tu nombre').max(80),
  email,
  password: z.string().min(10, 'La contraseña necesita al menos 10 caracteres').max(200),
  invite: z.string().max(200).default(''),
});

export const loginSchema = z.object({ email, password: z.string().min(1).max(200) });

export const personSchema = z.object({
  name: z.string().trim().min(1, 'Escribe un nombre').max(80),
  day: z.number().int().min(1).max(31),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(1900).max(2200).nullable().default(null),
  category: z.enum(['amor', 'familia', 'amigos', 'trabajo', 'otros']).default('familia'),
  color: hex.default('#d8262f'),
  notes: z.string().trim().max(500).default(''),
  remind: z.boolean().default(true),
}).refine((p) => {
  const d = new Date(Date.UTC(p.year ?? 2000, p.month - 1, p.day)); // 2000 es bisiesto
  return d.getUTCMonth() === p.month - 1;
}, { message: 'Esa fecha no existe', path: ['day'] });

export const settingsSchema = z.object({
  theme: z.object({
    paper: hex.default('#f3f5fa'),
    ink: hex.default('#1d2b7c'),
    accent: hex.default('#d3202b'),
    sky: hex.default('#0e1642'),
  }).prefault({}),
  print: z.object({
    size: z.enum(['letter', 'a4', 'tabloid', 'half', 'office']).default('letter'),
    orientation: z.enum(['landscape', 'portrait']).default('landscape'),
    font: z.enum(['almanaque', 'redonda', 'manuscrita']).default('almanaque'),
    paper: hex.default('#ffffff'),
    ink: hex.default('#1d2b7c'),
    accent: hex.default('#d3202b'),
    weekStart: z.union([z.literal(0), z.literal(1)]).default(0),
    moon: z.enum(['phases', 'daily', 'off']).default('phases'),
    saints: z.boolean().default(true),
    holidays: z.enum(['sv', 'none']).default('sv'),
    minis: z.boolean().default(true),
    ages: z.boolean().default(true),
    title: z.string().trim().max(60).default(''),
    footer: z.string().trim().max(140).default(''),
  }).prefault({}),
  reminders: z.object({
    email: z.boolean().default(true),
    daysBefore: z.array(z.number().int().min(0).max(60)).max(6).default([0, 1, 7]),
    hour: z.number().int().min(0).max(23).default(7),
    timezone: timezone.default('America/El_Salvador'),
  }).prefault({}),
});

// El servidor hace una petición a esta dirección, así que solo se aceptan los
// servicios de push de los navegadores (Chrome, Firefox, Safari y Edge).
const PUSH_HOSTS = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*(push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com))$/;
const endpoint = z.url().max(2000).refine((value) => {
  const url = new URL(value);
  return url.protocol === 'https:' && !url.port && PUSH_HOSTS.test(url.hostname);
}, 'Este navegador usa un servicio de notificaciones que no conozco');

export const subscriptionSchema = z.object({
  endpoint,
  keys: z.object({
    p256dh: z.string().regex(/^[\w-]{80,120}=*$/),
    auth: z.string().regex(/^[\w-]{16,40}=*$/),
  }),
});
export const unsubscribeSchema = z.object({ endpoint: z.string().max(2000) });

export const seenSchema = z.object({
  personId: z.number().int().positive(),
  date: z.iso.date(),
  lead: z.number().int().min(0).max(60),
});
