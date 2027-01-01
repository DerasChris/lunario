# Poner Lunario en la VPS

Siete niveles. Cada uno termina con una comprobación: si se cumple, pasa al siguiente.

Donde diga `TU_IP`, `TU_DOMINIO`, `TU_CORREO` o `URL_DEL_REPO`, escribe los tuyos.

Lo que vas a armar:

```
Internet ──▶ Nginx ──▶ PHP (Laravel) ──▶ Node (Express) ──▶ MySQL
             puertos 80 y 443            solo dentro del servidor
```

## Nivel 1 · Entrar al servidor

En el panel de Hostinger, crea la VPS con **Ubuntu 26.04** y 2 GB de memoria o más. Copia su IP y entra:

```bash
ssh root@TU_IP
```

**Lo primero: cambia la contraseña de `root`.** La que recibiste es temporal. Elige una larga, que no uses en otro sitio, y guárdala en un gestor de contraseñas. Al escribirla no verás nada en pantalla: es normal.

```bash
passwd
```

Actualiza el sistema y crea tu propio usuario, para no trabajar siempre como `root`:

```bash
apt update && apt upgrade -y
adduser luna
usermod -aG sudo luna
```

**Comprobación:** cierra con `exit`, entra con `ssh luna@TU_IP` y `sudo whoami` responde `root`. Desde aquí, trabaja siempre como `luna`.

## Nivel 2 · Cerrar las puertas que no se usan

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

Permite OpenSSH **antes** de activar el firewall o te quedarás fuera. Si pasa, el panel de Hostinger tiene una terminal de emergencia.

Ahora que `luna` funciona, impide que alguien intente entrar como `root` desde internet:

```bash
echo 'PermitRootLogin no' | sudo tee /etc/ssh/sshd_config.d/00-lunario.conf
sudo sshd -t && sudo systemctl reload ssh
```

**Comprobación:** `sudo ufw status` muestra OpenSSH, 80 y 443. Sin cerrar esta ventana, abre otra: `ssh luna@TU_IP` entra y `ssh root@TU_IP` ya no.

## Nivel 3 · Instalar las herramientas

Nginx recibe las visitas, PHP mueve Laravel, Node mueve la API y MySQL guarda los datos. Composer y npm instalan las piezas de cada uno:

```bash
sudo apt install -y git curl unzip nginx mysql-server nodejs npm composer php-fpm php-cli php-curl php-mbstring php-xml php-zip
```

**Comprobación:** `node -v` empieza con `v22`, `php -v` con `PHP 8.5`, y `http://TU_IP` muestra la bienvenida de Nginx.

## Nivel 4 · Apuntar el dominio

En la zona DNS del dominio, crea un registro **A** con la IP de la VPS. Puede ser un subdominio, como `lunario.tudominio.com`. Si existe un registro AAAA para ese mismo nombre y no apunta a la VPS, bórralo.

**Comprobación:** `getent ahostsv4 TU_DOMINIO` muestra la IP de la VPS. Puede tardar un rato.

¿Todavía sin dominio? Sigue igual: en el nivel 5 usa `http://TU_IP` en `crear-env.sh`, pon `TU_IP` en lugar de `TU_DOMINIO` en Nginx y sáltate el certificado. Úsalo solo para probar, porque la contraseña viaja sin cifrar.

## Nivel 5 · Clonar y encender

**Traer el código**

```bash
sudo mkdir -p /var/www/lunario
sudo chown $USER: /var/www/lunario
git clone URL_DEL_REPO /var/www/lunario
cd /var/www/lunario
```

Si el repositorio es privado, GitHub no acepta tu contraseña normal. Crea una llave con `ssh-keygen -t ed25519`, agrega el contenido de `~/.ssh/id_ed25519.pub` en *Settings → Deploy keys* del repositorio y clona con la dirección `git@github.com:…`.

**Crear las claves y la base de datos.** Anota el código de invitación que aparece:

```bash
./scripts/crear-env.sh TU_DOMINIO
sudo ./scripts/crear-base.sh
```

**Instalar las dependencias y compilar**

```bash
./scripts/construir.sh
```

**Dar permisos a PHP.** Solo escribe en dos carpetas, y necesita leer su configuración:

```bash
sudo chgrp -R www-data frontend/storage frontend/bootstrap/cache frontend/.env
sudo chmod -R g+rwX frontend/storage frontend/bootstrap/cache
sudo find frontend/storage frontend/bootstrap/cache -type d -exec chmod g+s {} +
sudo chmod 640 frontend/.env
```

**Encender la API** y dejarla como servicio:

```bash
sed "s/USUARIO/$USER/" deploy/lunario-api.service | sudo tee /etc/systemd/system/lunario-api.service
sudo systemctl daemon-reload
sudo systemctl enable --now lunario-api
curl http://127.0.0.1:4000/health
```

El último comando responde `{"ok":true}`. Si no, espera unos segundos y repítelo.

**Conectar Nginx.** Copia la configuración y ábrela para cambiar `TU_DOMINIO` por el tuyo:

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/lunario
sudo nano /etc/nginx/sites-available/lunario
```

Guarda con `Ctrl+O`, sal con `Ctrl+X` y actívala:

```bash
sudo ln -s /etc/nginx/sites-available/lunario /etc/nginx/sites-enabled/lunario
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

**Poner el candado (HTTPS)**

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx --redirect -d TU_DOMINIO
```

El certificado se renueva solo.

**Comprobación:** `https://TU_DOMINIO` abre la página de entrada, con candado.

## Nivel 6 · Crear la cuenta y el primer cumpleaños

Abre `https://TU_DOMINIO/registro`. Si perdiste el código de invitación:

```bash
grep INVITE_CODE /var/www/lunario/backend/.env
```

**Comprobación:** agrega un cumpleaños y míralo girar alrededor de la Luna.

## Nivel 7 · Avisos y respaldos

**Programar el cron.** Cada 15 minutos revisa si toca avisar de algún cumpleaños, y cada noche guarda un respaldo. Abre el editor:

```bash
crontab -e
```

Agrega estas dos líneas al final y guarda:

```cron
*/15 * * * * cd /var/www/lunario/backend && /usr/bin/node --env-file=.env src/cron.js >> $HOME/avisos.log 2>&1
0 3 * * * /var/www/lunario/scripts/respaldar.sh >> $HOME/respaldos.log 2>&1
```

Para no esperar, ejecútalo una vez a mano:

```bash
cd /var/www/lunario/backend && node --env-file=.env src/cron.js
```

**Activar las notificaciones del navegador.** En *Ajustes → En este navegador*, pulsa «Activar notificaciones» y acepta el permiso. Hazlo en cada dispositivo donde quieras recibirlas. Necesitan HTTPS. En iPhone, primero abre Lunario en Safari, elige *Compartir → Agregar a inicio* y ábrelo desde ese ícono.

**Avisos por correo (opcional).** Edita el archivo con `nano /var/www/lunario/backend/.env`. Con un buzón de Hostinger:

```ini
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=avisos@tudominio.com
SMTP_PASSWORD='la contraseña del buzón'
MAIL_FROM=avisos@tudominio.com
```

Aplica los cambios:

```bash
sudo systemctl restart lunario-api
```

**Comprobación:** Ajustes dice que el servidor revisó los avisos hace pocos minutos, «Enviar notificación de prueba» aparece en tu pantalla, y `./scripts/respaldar.sh` crea un archivo en `respaldos/`. Baja una copia a tu computadora de vez en cuando: si se pierde la VPS, se pierden los respaldos que viven en ella.

---

## Después

Todos estos comandos se ejecutan en `/var/www/lunario`.

**Publicar cambios** (respalda, trae lo nuevo, compila y reinicia)

```bash
./scripts/publicar.sh
```

**Ver qué está pasando**

```bash
sudo journalctl -u lunario-api -f
sudo tail -f /var/log/nginx/error.log
tail ~/avisos.log
```

**Olvidé la contraseña**

```bash
cd backend && node --env-file=.env src/reset-password.js TU_CORREO
```

**Restaurar un respaldo**

```bash
./scripts/restaurar.sh respaldos/ARCHIVO.sql.gz
```

## Si algo falla

| Síntoma | Qué revisar |
| --- | --- |
| Error 502 | PHP está apagado: `sudo systemctl status php8.5-fpm`. |
| Error 500 | Casi siempre son permisos. Repite «Dar permisos a PHP» y mira `/var/log/nginx/error.log`. |
| «El servidor no responde» al entrar | La API está apagada: `sudo systemctl status lunario-api` y `sudo journalctl -u lunario-api -n 50`. |
| Sale la bienvenida de Nginx | Falta borrar el sitio `default` o recargar Nginx. |
| Certbot no da el certificado | El dominio aún no apunta a la VPS o el puerto 80 está cerrado. |
| `Access denied` en la API | Repite `sudo ./scripts/crear-base.sh` y reinicia la API. |
| Cambié `frontend/.env` y no pasa nada | Laravel guarda su configuración: ejecuta `php artisan config:cache` dentro de `frontend/`. |
| Ajustes dice que el cron no corre | Revisa `crontab -l` y `~/avisos.log`. |
| No llegan notificaciones | Prueba el botón de Ajustes. Si falla, desactívalas y actívalas de nuevo. Revisa también que el sistema no esté en «No molestar». |
| No llegan correos | Usa el botón de prueba y mira el registro de la API. |
