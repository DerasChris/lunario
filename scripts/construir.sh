#!/usr/bin/env bash
# Instala dependencias y prepara la app. Sirve la primera vez y en cada cambio.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "── API"
(cd backend && npm ci --omit=dev)

echo "── Web"
cd frontend
composer install --no-dev --optimize-autoloader --no-interaction
npm ci
npm run build
php artisan config:cache
php artisan route:cache
php artisan view:cache
echo "Todo construido."
