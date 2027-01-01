// Muestra un par de claves VAPID nuevo. No necesita dependencias instaladas.
// Identifican a este servidor ante los navegadores que reciben notificaciones.
import { createECDH } from 'node:crypto';

const pair = createECDH('prime256v1');
pair.generateKeys();
// Una clave privada puede empezar en cero: se rellena a 32 bytes.
const privateKey = Buffer.concat([Buffer.alloc(32), pair.getPrivateKey()]).subarray(-32);
console.log(`VAPID_PUBLIC_KEY=${pair.getPublicKey('base64url')}`);
console.log(`VAPID_PRIVATE_KEY=${privateKey.toString('base64url')}`);
