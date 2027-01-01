// Notificaciones del navegador. Las envía el cron del servidor, así que llegan
// aunque Lunario esté cerrado.
import { api, store } from './store.js';

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export const registerWorker = () => navigator.serviceWorker?.register('/sw.js').catch((err) => console.warn('Service worker:', err));

const ready = async () => { await registerWorker(); return navigator.serviceWorker.ready; };

export const currentSubscription = async () => (pushSupported() ? (await ready()).pushManager.getSubscription() : null);

const keyBytes = (base64url) => Uint8Array.from(atob(base64url.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const sameKey = (sub, key) => {
  const used = new Uint8Array(sub.options.applicationServerKey ?? []);
  return used.length === key.length && used.every((b, i) => b === key[i]);
};

export async function enablePush() {
  if (await Notification.requestPermission() !== 'granted') {
    throw new Error('El navegador no dio permiso. Actívalo en el candado junto a la dirección e intenta de nuevo.');
  }
  const { pushManager } = await ready();
  const key = keyBytes(store.user.pushKey);
  let sub = await pushManager.getSubscription();
  // Si el servidor cambió de claves, la suscripción vieja ya no sirve.
  if (sub && !sameKey(sub, key)) { await sub.unsubscribe(); sub = null; }
  try {
    sub ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  } catch (err) {
    console.warn('Push:', err);
    throw new Error('El navegador no pudo activar las notificaciones. Revisa que no estén bloqueadas.');
  }
  const { endpoint, keys } = sub.toJSON();
  await api('POST', 'push/subscribe', { endpoint, keys });
}

export async function disablePush() {
  const sub = await currentSubscription();
  if (!sub) return;
  await api('POST', 'push/unsubscribe', { endpoint: sub.endpoint });
  await sub.unsubscribe();
}
