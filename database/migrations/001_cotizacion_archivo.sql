-- V3.0: archivo PDF adjunto por cotización (1 archivo vigente por cotización).
-- El PDF vive en el almacenamiento (disco/S3); aquí solo su referencia y metadatos.
CREATE TABLE IF NOT EXISTS cotizacion_archivo (
  id_archivo INT AUTO_INCREMENT PRIMARY KEY,
  id_cotizacion INT NOT NULL UNIQUE,
  nombre_original VARCHAR(255) NOT NULL,
  clave_almacenamiento VARCHAR(255) NOT NULL UNIQUE,
  driver VARCHAR(20) NOT NULL DEFAULT 'local',
  mime VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
  tamano_bytes INT NOT NULL,
  sha256 CHAR(64) NOT NULL,
  subido_por INT NULL,
  subido_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ca_cotizacion FOREIGN KEY (id_cotizacion) REFERENCES cotizacion(id_cotizacion) ON DELETE CASCADE,
  CONSTRAINT fk_ca_usuario FOREIGN KEY (subido_por) REFERENCES usuario(id_usuario) ON DELETE SET NULL
);
