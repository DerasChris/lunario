CREATE TABLE users (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(80)  NOT NULL,
  email         VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  feed_token    CHAR(48)     NOT NULL UNIQUE,
  settings      JSON         NOT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE tokens (
  token_hash CHAR(64)        NOT NULL PRIMARY KEY,
  user_id    BIGINT UNSIGNED NOT NULL,
  expires_at DATETIME        NOT NULL,
  INDEX (expires_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- El año es opcional: no siempre se sabe (o se quiere decir) la edad.
CREATE TABLE people (
  id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    BIGINT UNSIGNED  NOT NULL,
  name       VARCHAR(80)      NOT NULL,
  day        TINYINT UNSIGNED NOT NULL,
  month      TINYINT UNSIGNED NOT NULL,
  year       SMALLINT UNSIGNED NULL,
  category   VARCHAR(20)      NOT NULL DEFAULT 'familia',
  color      CHAR(7)          NOT NULL DEFAULT '#d8262f',
  notes      VARCHAR(500)     NOT NULL DEFAULT '',
  remind     BOOLEAN          NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id, month, day),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Evita mandar dos veces el mismo aviso.
CREATE TABLE reminder_log (
  person_id   BIGINT UNSIGNED  NOT NULL,
  occurs_on   DATE             NOT NULL,
  days_before TINYINT UNSIGNED NOT NULL,
  sent_at     TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (person_id, occurs_on, days_before),
  FOREIGN KEY (person_id) REFERENCES people(id) ON DELETE CASCADE
) ENGINE=InnoDB;
