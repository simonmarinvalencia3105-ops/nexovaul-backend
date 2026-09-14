-- =====================================================================
-- MY_DOCTOR / MyDoctor - Esquema de base de datos (MySQL - Clever Cloud)
-- =====================================================================

CREATE TABLE IF NOT EXISTS usuarios (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  nombre          VARCHAR(80)  NOT NULL,
  apellido        VARCHAR(80)  NOT NULL,
  documento       VARCHAR(20)  NOT NULL UNIQUE,
  correo          VARCHAR(120) NOT NULL UNIQUE,
  contrasena      VARCHAR(255) NOT NULL,
  telefono        VARCHAR(20),
  rol             ENUM('paciente', 'administrador') NOT NULL DEFAULT 'paciente',
  fecha_registro  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS especialidades (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  nombre       VARCHAR(80) NOT NULL,
  descripcion  TEXT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS especialistas (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  nombre            VARCHAR(80)  NOT NULL,
  apellido          VARCHAR(80)  NOT NULL,
  especialidad_id   INT NOT NULL,
  correo            VARCHAR(120),
  telefono          VARCHAR(20),
  biografia         TEXT,
  CONSTRAINT fk_especialistas_especialidad
    FOREIGN KEY (especialidad_id) REFERENCES especialidades(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS horarios_disponibles (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  especialista_id   INT NOT NULL,
  dia_semana        VARCHAR(12) NOT NULL,
  hora_inicio       TIME NOT NULL,
  hora_fin          TIME NOT NULL,
  disponible        BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_horarios_especialista
    FOREIGN KEY (especialista_id) REFERENCES especialistas(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS citas (
  id                   INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id           INT NOT NULL,
  especialista_id      INT NOT NULL,
  fecha                DATE NOT NULL,
  hora                 TIME NOT NULL,
  estado               ENUM('confirmada', 'cancelada', 'realizada') NOT NULL DEFAULT 'confirmada',
  motivo_cancelacion   VARCHAR(200),
  fecha_creacion       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_citas_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_citas_especialista
    FOREIGN KEY (especialista_id) REFERENCES especialistas(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_citas_fecha (fecha),
  INDEX idx_citas_estado (estado)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notificaciones (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id    INT NOT NULL,
  cita_id       INT NOT NULL,
  tipo          VARCHAR(40) NOT NULL,
  mensaje       VARCHAR(255) NOT NULL,
  fecha_envio   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  leido         BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT fk_notificaciones_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_notificaciones_cita
    FOREIGN KEY (cita_id) REFERENCES citas(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;
