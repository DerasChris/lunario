# Poner Lunario en la VPS

Siete niveles. Cada uno termina con una comprobación: si se cumple, pasa al siguiente.

Donde diga `TU_IP`, `TU_DOMINIO` o `URL_DEL_REPO`, escribe los tuyos.

## Nivel 1 · Entrar al servidor

En el panel de Hostinger, crea la VPS con **Ubuntu 24.04** y 2 GB de memoria o más. Copia su IP y entra:

```bash
ssh root@TU_IP
```

Actualiza el sistema y crea tu propio usuario, para no trabajar siempre como `root`:

```bash
apt update && apt upgrade -y
adduser luna
usermod -aG sudo luna
```

**Comprobación:** cierra con `exit`, entra con `ssh luna@TU_IP` y `sudo whoami` responde `root`.

## Nivel 2 · Cerrar las puertas que no se usan

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443
sudo ufw enable
```

Permite OpenSSH **antes** de activar el firewall o te quedarás fuera. Si pasa, el panel de Hostinger tiene una terminal de emergencia.

**Comprobación:** `sudo ufw status` muestra OpenSSH, 80 y 443.

## Nivel 3 · Instalar Docker

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
```

Sal y vuelve a entrar para que tome efecto.

**Comprobación:** `docker run --rm hello-world` te saluda.

## Nivel 4 · Apuntar el dominio

En la zona DNS del dominio, crea un registro **A** con la IP de la VPS. Puede ser un subdominio, como `lunario.tudominio.com`. Si existe un registro AAAA para ese mismo nombre y no apunta a la VPS, bórralo.

**Comprobación:** `getent ahostsv4 TU_DOMINIO` muestra la IP de la VPS. Puede tardar un rato.

¿Todavía sin dominio? Sigue igual y deja el dominio vacío en el nivel 5: entrarás por `http://TU_IP`, sin candado. Úsalo solo para probar, porque la contraseña viaja sin cifrar.

## Nivel 5 · Traer el código y encenderlo

```bash
git clone URL_DEL_REPO lunario
cd lunario
./scripts/crear-env.sh TU_DOMINIO
docker compose up -d --build
```

Si el repositorio es privado, GitHub no acepta tu contraseña normal. Crea una llave con `ssh-keygen -t ed25519`, agrega el contenido de `~/.ssh/id_ed25519.pub` en *Settings → Deploy keys* del repositorio y clona con la dirección `git@github.com:…`.

La primera vez tarda unos minutos. El certificado HTTPS se pide solo.

**Comprobación:** `docker compose ps` muestra `web`, `api` y `db` encendidos, y `https://TU_DOMINIO` abre la página de entrada.

## Nivel 6 · Crear la cuenta y el primer cumpleaños

Abre `https://TU_DOMINIO/registro`. El código de invitación lo mostró el script; si lo perdiste:

```bash
grep INVITE_CODE .env
```

**Comprobación:** agrega un cumpleaños y míralo girar alrededor de la Luna.

## Nivel 7 · Avisos por correo y respaldos

Edita el archivo con `nano .env` y completa los datos de tu correo. Con un buzón de Hostinger:

```ini
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=avisos@tudominio.com
SMTP_PASSWORD='la contraseña del buzón'
MAIL_FROM=avisos@tudominio.com
```

Las comillas simples evitan problemas con símbolos como `$`. Aplica los cambios:

```bash
docker compose up -d
```

Programa un respaldo cada noche: ejecuta `crontab -e` y agrega esta línea al final.

```cron
0 3 * * * $HOME/lunario/scripts/respaldar.sh >> $HOME/respaldos.log 2>&1
```

**Comprobación:** en *Ajustes → Avisos*, «Enviar correo de prueba» llega a tu bandeja, y `./scripts/respaldar.sh` crea un archivo en `respaldos/`. Baja una copia a tu computadora de vez en cuando: si se pierde la VPS, se pierden los respaldos que viven en ella.

---

## Después

**Publicar cambios**

```bash
cd ~/lunario && ./scripts/respaldar.sh && git pull && docker compose up -d --build
```

**Ver qué está pasando**

```bash
docker compose logs -f --tail=100
```

**Olvidé la contraseña**

```bash
docker compose exec api node src/reset-password.js TU_CORREO
```

**Restaurar un respaldo**

```bash
./scripts/restaurar.sh respaldos/ARCHIVO.sql.gz
```

## Si algo falla

| Síntoma | Qué revisar |
| --- | --- |
| La página no abre | `docker compose ps`. Si falta uno, `docker compose logs` con su nombre: `web`, `api` o `db`. |
| El navegador dice que el sitio no es seguro | El dominio aún no apunta a la VPS, o el puerto 80 está cerrado. Mira `docker compose logs web`. |
| «El servidor no responde» al entrar | La API o la base siguen arrancando. Espera un minuto y mira `docker compose logs api`. |
| `address already in use` en el puerto 80 | Hay otro servidor web. Búscalo con `sudo ss -ltnp 'sport = :80'`. |
| La base rechaza la contraseña | El `.env` cambió después del primer arranque. Recupera el original: MySQL conserva la contraseña con la que nació. |
| No llegan correos | Usa el botón de prueba y mira `docker compose logs api`. |

`docker compose down` apaga todo y conserva los datos. **`docker compose down -v` borra la base de datos.**
