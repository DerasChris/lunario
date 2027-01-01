#!/usr/bin/env bash
# Guarda una copia de la base de datos en respaldos/ y conserva las 14 últimas.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
mkdir -p respaldos
file="respaldos/lunario-$(date +%F-%H%M%S).sql.gz"
trap 'rm -f "$file.tmp"' EXIT
docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump -uroot --single-transaction lunario' | gzip > "$file.tmp"
mv "$file.tmp" "$file"
ls -1t respaldos/lunario-*.sql.gz | tail -n +15 | xargs -r rm --
echo "Copia guardada en $file"
