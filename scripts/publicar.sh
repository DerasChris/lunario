#!/usr/bin/env bash
# Publica la última versión del repositorio. Uso: ./scripts/publicar.sh
set -euo pipefail
cd "$(dirname "$0")/.."
./scripts/respaldar.sh
git pull --ff-only
./scripts/construir.sh
sudo systemctl restart lunario-api
sudo systemctl reload "php$(php -r 'echo PHP_MAJOR_VERSION, ".", PHP_MINOR_VERSION;')-fpm"
echo "Versión nueva publicada."
