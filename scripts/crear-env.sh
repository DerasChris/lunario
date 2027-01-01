#!/usr/bin/env bash
# Crea el archivo .env con claves aleatorias. Uso: ./scripts/crear-env.sh [dominio]
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -e .env ]; then
  echo "Ya existe un .env y no lo voy a tocar: sus claves abren tu base de datos." >&2
  exit 1
fi

domain="${1:-}"
url="http://localhost"
if [ -n "$domain" ]; then url="https://$domain"; fi
invite="$(openssl rand -hex 5)"

umask 077
sed -e "s|^DOMAIN=.*|DOMAIN=$domain|" \
    -e "s|^APP_URL=.*|APP_URL=$url|" \
    -e "s|^INVITE_CODE=.*|INVITE_CODE=$invite|" \
    -e "s|^APP_KEY=.*|APP_KEY=base64:$(openssl rand -base64 32)|" \
    -e "s|^DB_PASSWORD=.*|DB_PASSWORD=$(openssl rand -hex 24)|" \
    -e "s|^DB_ROOT_PASSWORD=.*|DB_ROOT_PASSWORD=$(openssl rand -hex 24)|" \
    .env.example > .env

echo "Listo: creé .env para $url"
echo "Código de invitación para crear tu cuenta: $invite"
