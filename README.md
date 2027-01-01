# Lunario

Un calendario de cumpleaños que avisa, se imprime y sabe en qué fase está la Luna.

- **Inicio**: el año como una órbita 3D. Al girarla, la Luna muestra la fase real de cada día.
- **Calendario**: hojas que se arrancan, con los nombres en su día, santoral, feriados y fases lunares.
- **Imprimir**: un mes, los doce o el año en una hoja. Carta, A4, tabloide, ½ oficina (10×15") y oficina (15×20").
- **Recordatorios**: una campana dentro de la app, notificaciones del navegador aunque esté cerrada, correo y calendario suscrito en el teléfono. Los envía un cron.
- **Ajustes**: seis temas de color y colores libres. Sirve para cualquier año entre 1900 y 2200.

## Cómo está hecho

```
Navegador ──HTTPS──▶ web (Laravel + Three.js) ──▶ api (Express) ──▶ db (MySQL)
                     única puerta a internet      solo local        solo local
```

| Carpeta | Qué hay |
| --- | --- |
| `frontend/` | Laravel 12: páginas, sesión y puente hacia la API. El JavaScript está en `resources/js`. |
| `backend/` | Express 5: cuentas, personas, ajustes, avisos y `.ics`. Las tablas están en `migrations/`. |
| `deploy/` | Configuración de Nginx y el servicio que mantiene viva la API. |
| `scripts/` | Crear claves y base de datos, construir, publicar, respaldar y restaurar. |
| `docs/DESPLIEGUE.md` | **La guía para ponerlo en la VPS, paso a paso.** |

Laravel no toca la base de datos. El token de la API vive en la sesión del servidor y nunca llega al navegador.

## Probarlo en tu computadora

Necesitas Node 22, PHP 8.2 o más nuevo, Composer y MySQL 8 con una base `lunario`. En dos terminales:

```bash
cd backend && cp .env.example .env && npm install && npm run dev
```

```bash
cd frontend && cp .env.example .env && composer install && php artisan key:generate && npm install && npm run build && php artisan serve
```

Antes del primer arranque, completa `DB_PASSWORD` e `INVITE_CODE` en `backend/.env`. Para probar las notificaciones, agrega también las dos claves que muestra `node src/crear-vapid.js`, y ejecuta `npm run cron` para enviar los avisos del momento.

## Pruebas

```bash
cd backend && npm test
cd frontend && npm test && php artisan test
```

En GitHub, cada `push` corre estas pruebas y además repite el despliegue de la guía en un Ubuntu 26.04 limpio.

## Detalles que conviene saber

- Quien nació el 29 de febrero aparece el 28 en los años que no son bisiestos.
- Las fases lunares se calculan con el método de Meeus y se muestran en la zona horaria de Ajustes.
- El santoral está en `frontend/resources/js/lib/saints.js` y los feriados en `lib/dates.js`. Son listas simples, fáciles de corregir.
- Para cambiar la base de datos, agrega un archivo nuevo en `backend/migrations` (`002_…sql`). Se aplica solo al arrancar.
