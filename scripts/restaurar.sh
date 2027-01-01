#!/usr/bin/env bash
# Reemplaza la base de datos por una copia. Uso: ./scripts/restaurar.sh respaldos/archivo.sql.gz
set -euo pipefail
file="$(realpath "${1:?Dime qué archivo restaurar}")"
cd "$(dirname "$0")/.."
gzip -t "$file"
read -r -p "Esto reemplaza los datos actuales por los de $(basename "$file"). Escribe SI para seguir: " answer
[ "$answer" = "SI" ] || { echo "No cambié nada."; exit 1; }
gunzip -c "$file" | docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot lunario'
docker compose restart api
echo "Datos restaurados."
