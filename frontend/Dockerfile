# 1. Compila el JavaScript y el CSS
FROM node:22-alpine AS assets
WORKDIR /app
COPY package.json package-lock.json vite.config.js ./
RUN npm ci
COPY resources ./resources
RUN npm run build

# 2. Laravel sobre FrankenPHP: incluye Caddy, que pide y renueva el certificado HTTPS
FROM dunglas/frankenphp:1-php8.4
RUN install-php-extensions opcache zip
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /app
ENV APP_ENV=production APP_DEBUG=false APP_NAME=Lunario APP_LOCALE=es LOG_CHANNEL=stderr \
    SESSION_DRIVER=file SESSION_LIFETIME=43200 SESSION_ENCRYPT=true CACHE_STORE=file QUEUE_CONNECTION=sync
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --no-interaction
COPY . .
COPY --from=assets /app/public/build ./public/build
RUN mkdir -p bootstrap/cache storage/logs storage/framework/cache/data storage/framework/sessions storage/framework/views \
 && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
 && composer dump-autoload --no-dev --optimize \
 && php artisan view:cache && php artisan route:cache
CMD ["sh", "-c", "php artisan config:cache && exec frankenphp run --config /etc/frankenphp/Caddyfile"]
