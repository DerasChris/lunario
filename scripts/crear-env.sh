#!/usr/bin/env bash
# Crea backend/.env y frontend/.env con claves aleatorias.
# Uso: ./scripts/crear-env.sh tu-dominio.com     (con HTTPS)
#      ./scripts/crear-env.sh http://TU_IP       (solo para probar, sin dominio)
set -euo pipefail
cd "$(dirname "$0")/.."

target="${1:?Dime el dominio. Ejemplo: ./scripts/crear-env.sh lunario.ejemplo.com}"
case "$target" in
  http://* | https://*) url="${target%/}" ;;
  *) url="https://$target" ;;
esac

command -v node > /dev/null || { echo "Falta Node: vuelve al nivel 3 de la guía." >&2; exit 1; }

for file in backend/.env frontend/.env; do
  if [ -e "$file" ]; then
    echo "Ya existe $file y no lo voy a tocar: sus claves abren tu base de datos." >&2
    exit 1
  fi
done

invite="$(openssl rand -hex 5)"
umask 077
sed -e "s|^APP_URL=.*|APP_URL=$url|" \
    -e "s|^INVITE_CODE=.*|INVITE_CODE=$invite|" \
    -e "s|^DB_PASSWORD=.*|DB_PASSWORD=$(openssl rand -hex 24)|" \
    -e '/^VAPID_/d' \
    backend/.env.example > backend/.env
printf '\n%s\n' "$(node backend/src/crear-vapid.js)" >> backend/.env
sed -e "s|^APP_ENV=.*|APP_ENV=production|" \
    -e "s|^APP_DEBUG=.*|APP_DEBUG=false|" \
    -e "s|^APP_URL=.*|APP_URL=$url|" \
    -e "s|^APP_KEY=.*|APP_KEY=base64:$(openssl rand -base64 32)|" \
    frontend/.env.example > frontend/.env

echo "Listo: creé backend/.env y frontend/.env para $url"
echo "Código de invitación para crear tu cuenta: $invite"
