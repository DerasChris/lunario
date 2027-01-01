#!/usr/bin/env bash
# Crea la base de datos y su usuario con la contraseña de backend/.env.
# Uso: sudo ./scripts/crear-base.sh      (se puede repetir sin perder datos)
set -euo pipefail
cd "$(dirname "$0")/.."
password="$(sed -n 's/^DB_PASSWORD=//p' backend/.env)"
[[ "$password" =~ ^[a-f0-9]{48}$ ]] || { echo "Primero ejecuta ./scripts/crear-env.sh" >&2; exit 1; }

mysql -u root <<SQL
CREATE DATABASE IF NOT EXISTS lunario CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'lunario'@'localhost' IDENTIFIED BY '$password';
ALTER USER 'lunario'@'localhost' IDENTIFIED BY '$password';
GRANT ALL PRIVILEGES ON lunario.* TO 'lunario'@'localhost';
SQL
echo "Base de datos lista."
