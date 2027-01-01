-- Navegadores que aceptaron recibir notificaciones.
CREATE TABLE push_subscriptions (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       BIGINT UNSIGNED NOT NULL,
  endpoint_hash CHAR(64)        NOT NULL UNIQUE,
  endpoint      VARCHAR(2000)   NOT NULL,
  p256dh        VARCHAR(200)    NOT NULL,
  auth          VARCHAR(100)    NOT NULL,
  created_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- El mismo aviso se anota por canal: correo, push y «visto» dentro de la app.
ALTER TABLE reminder_log
  ADD COLUMN channel VARCHAR(10) NOT NULL DEFAULT 'email',
  DROP PRIMARY KEY,
  ADD PRIMARY KEY (person_id, occurs_on, days_before, channel);

-- Datos sueltos del servidor, como la última vez que corrió el cron.
CREATE TABLE app_state (
  name       VARCHAR(50) NOT NULL PRIMARY KEY,
  updated_at DATETIME    NOT NULL
) ENGINE=InnoDB;
