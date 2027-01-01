#!/usr/bin/env bash
# Guarda una copia de la base de datos en respaldos/ y conserva las 14 últimas.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
mkdir -p respaldos
value() { sed -n "s/^$1=//p" backend/.env; }
file="respaldos/lunario-$(date +%F-%H%M%S).sql.gz"
trap 'rm -f "$file.tmp"' EXIT
MYSQL_PWD="$(value DB_PASSWORD)" mysqldump -h "$(value DB_HOST)" -P "$(value DB_PORT)" -u "$(value DB_USER)" \
  --single-transaction --no-tablespaces "$(value DB_NAME)" | gzip > "$file.tmp"
mv "$file.tmp" "$file"
ls -1t respaldos/lunario-*.sql.gz | tail -n +15 | xargs -r rm --
echo "Copia guardada en $file"
