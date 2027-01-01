#!/usr/bin/env bash
# Reemplaza los datos por los de una copia. Uso: ./scripts/restaurar.sh respaldos/archivo.sql.gz
set -euo pipefail
file="$(realpath "${1:?Dime qué archivo restaurar}")"
cd "$(dirname "$0")/.."
gzip -t "$file"
read -r -p "Esto reemplaza los datos actuales por los de $(basename "$file"). Escribe SI para seguir: " answer
[ "$answer" = "SI" ] || { echo "No cambié nada."; exit 1; }
value() { sed -n "s/^$1=//p" backend/.env; }
gunzip -c "$file" | MYSQL_PWD="$(value DB_PASSWORD)" mysql -h "$(value DB_HOST)" -P "$(value DB_PORT)" -u "$(value DB_USER)" "$(value DB_NAME)"
echo "Datos restaurados."
