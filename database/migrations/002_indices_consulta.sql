-- V3.0: índices para filtros de tablas. Compatible con MySQL 5.7+/8 y MariaDB
-- (las migraciones se ejecutan una sola vez, registradas en la tabla `migracion`).
CREATE INDEX idx_cotizacion_estado ON cotizacion (estado);
CREATE INDEX idx_movimiento_fecha ON movimiento (fecha_hora);
