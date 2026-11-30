CREATE DATABASE IF NOT EXISTS oag_inventarios
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE oag_inventarios;

-- ============================================================
-- 1. MÓDULO DE SEGURIDAD (Rol, Usuario)
-- ============================================================
CREATE TABLE IF NOT EXISTS rol (
  id_rol INT AUTO_INCREMENT PRIMARY KEY,
  nombre_rol VARCHAR(30) NOT NULL UNIQUE,
  descripcion VARCHAR(200),
  estado TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS usuario (
  id_usuario INT AUTO_INCREMENT PRIMARY KEY,
  nombre_completo VARCHAR(120) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  telefono VARCHAR(30),
  estado TINYINT(1) NOT NULL DEFAULT 1,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  id_rol INT NOT NULL,
  CONSTRAINT fk_usuario_rol FOREIGN KEY (id_rol) REFERENCES rol(id_rol)
);

-- ============================================================
-- 2. MÓDULO DE ALMACENES, CATEGORÍAS Y MATERIALES
-- ============================================================
CREATE TABLE IF NOT EXISTS almacen (
  id_almacen INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE,
  tipo_almacen ENUM('MATERIA_PRIMA', 'PRODUCTO_TERMINADO') NOT NULL,
  ubicacion VARCHAR(150),
  capacidad_max INT DEFAULT 1000,
  estado TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS categoria (
  id_categoria INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL UNIQUE,
  descripcion VARCHAR(200)
);

CREATE TABLE IF NOT EXISTS material (
  id_material INT AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(40) NOT NULL UNIQUE,
  nombre VARCHAR(120) NOT NULL,
  descripcion VARCHAR(255),
  unidad_medida VARCHAR(30) NOT NULL,
  stock_actual DECIMAL(12,2) NOT NULL DEFAULT 0,
  stock_minimo DECIMAL(12,2) NOT NULL DEFAULT 10,
  estado TINYINT(1) NOT NULL DEFAULT 1,
  id_categoria INT NOT NULL,
  CONSTRAINT fk_material_categoria FOREIGN KEY (id_categoria) REFERENCES categoria(id_categoria)
);

-- ============================================================
-- 3. MÓDULO DE PROVEEDORES, PAQUETES Y FACTURAS
-- ============================================================
CREATE TABLE IF NOT EXISTS proveedor (
  id_proveedor INT AUTO_INCREMENT PRIMARY KEY,
  nit VARCHAR(30) NOT NULL UNIQUE,
  razon_social VARCHAR(150) NOT NULL,
  contacto_nombre VARCHAR(100),
  telefono VARCHAR(30),
  email VARCHAR(120),
  direccion VARCHAR(200),
  estado TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS paquete_proveedor (
  id_paquete_prov INT AUTO_INCREMENT PRIMARY KEY,
  codigo_lote VARCHAR(50) NOT NULL UNIQUE,
  nombre_paquete VARCHAR(120) NOT NULL,
  descripcion VARCHAR(255),
  fecha_ingreso DATE NOT NULL,
  fecha_vencimiento DATE NULL,
  estado TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS factura (
  id_factura INT AUTO_INCREMENT PRIMARY KEY,
  numero_factura VARCHAR(50) NOT NULL UNIQUE,
  codigo_autorizacion VARCHAR(80),
  fecha_emision DATE NOT NULL,
  monto_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  estado ENUM('EMITIDA', 'PAGADA', 'ANULADA') NOT NULL DEFAULT 'EMITIDA',
  id_proveedor INT NOT NULL,
  CONSTRAINT fk_factura_proveedor FOREIGN KEY (id_proveedor) REFERENCES proveedor(id_proveedor)
);

-- ============================================================
-- 4. MÓDULO DE PRODUCCIÓN, CLIENTES, EMPAQUETADO Y COTIZACIONES
-- ============================================================
CREATE TABLE IF NOT EXISTS producto (
  id_producto INT AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(40) NOT NULL UNIQUE,
  nombre VARCHAR(120) NOT NULL,
  descripcion VARCHAR(255),
  precio_unitario DECIMAL(12,2) NOT NULL DEFAULT 0,
  stock_actual INT NOT NULL DEFAULT 0,
  stock_minimo INT NOT NULL DEFAULT 10,
  estado TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS cliente (
  id_cliente INT AUTO_INCREMENT PRIMARY KEY,
  nit_ci VARCHAR(30) NOT NULL UNIQUE,
  nombre_razon_social VARCHAR(150) NOT NULL,
  telefono VARCHAR(30),
  email VARCHAR(120),
  direccion VARCHAR(200),
  estado TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS paquete_producto (
  id_paquete_prod INT AUTO_INCREMENT PRIMARY KEY,
  codigo_paquete VARCHAR(50) NOT NULL UNIQUE,
  canti_total INT NOT NULL DEFAULT 0,
  cant_dejada INT NOT NULL DEFAULT 0,
  fecha_entrega DATE NULL,
  estado_entrega ENUM('PENDIENTE', 'PARCIAL', 'ENTREGADO') NOT NULL DEFAULT 'PENDIENTE',
  id_cliente INT NOT NULL,
  CONSTRAINT fk_paquete_prod_cliente FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente)
);

CREATE TABLE IF NOT EXISTS cotizacion (
  id_cotizacion INT AUTO_INCREMENT PRIMARY KEY,
  codigo_cotizacion VARCHAR(50) NOT NULL UNIQUE,
  fecha_emision DATE NOT NULL,
  fecha_plazo DATE NOT NULL,
  estado ENUM('PENDIENTE', 'APROBADA', 'RECHAZADA', 'VENCIDA') NOT NULL DEFAULT 'PENDIENTE',
  monto_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  observaciones VARCHAR(255),
  id_cliente INT NOT NULL,
  CONSTRAINT fk_cotizacion_cliente FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente)
);

-- ============================================================
-- 5. MÓDULO DE MOVIMIENTOS
-- ============================================================
CREATE TABLE IF NOT EXISTS movimiento (
  id_movimiento INT AUTO_INCREMENT PRIMARY KEY,
  tipo_movimiento ENUM('ENTRADA', 'SALIDA_PRODUCCION', 'SALIDA_CLIENTE', 'AJUSTE') NOT NULL,
  fecha_hora TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  observacion VARCHAR(255),
  referencia_doc VARCHAR(80),
  id_usuario INT NOT NULL,
  id_almacen INT NOT NULL,
  id_cliente INT NULL,
  id_proveedor INT NULL,
  CONSTRAINT fk_mov_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
  CONSTRAINT fk_mov_almacen FOREIGN KEY (id_almacen) REFERENCES almacen(id_almacen),
  CONSTRAINT fk_mov_cliente FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente),
  CONSTRAINT fk_mov_proveedor FOREIGN KEY (id_proveedor) REFERENCES proveedor(id_proveedor)
);

-- ============================================================
-- 6. TABLAS INTERMEDIAS (RELACIONES N:M)
-- ============================================================
CREATE TABLE IF NOT EXISTS almacen_paquete_proveedor (
  id_almacen INT NOT NULL,
  id_paquete_prov INT NOT NULL,
  stock_actual INT NOT NULL DEFAULT 0,
  stock_minimo INT NOT NULL DEFAULT 5,
  ubicacion_estante VARCHAR(50),
  PRIMARY KEY (id_almacen, id_paquete_prov),
  CONSTRAINT fk_app_almacen FOREIGN KEY (id_almacen) REFERENCES almacen(id_almacen),
  CONSTRAINT fk_app_paquete FOREIGN KEY (id_paquete_prov) REFERENCES paquete_proveedor(id_paquete_prov)
);

CREATE TABLE IF NOT EXISTS almacen_producto (
  id_almacen INT NOT NULL,
  id_producto INT NOT NULL,
  stock_actual INT NOT NULL DEFAULT 0,
  stock_minimo INT NOT NULL DEFAULT 10,
  ubicacion_estante VARCHAR(50),
  PRIMARY KEY (id_almacen, id_producto),
  CONSTRAINT fk_ap_almacen FOREIGN KEY (id_almacen) REFERENCES almacen(id_almacen),
  CONSTRAINT fk_ap_producto FOREIGN KEY (id_producto) REFERENCES producto(id_producto)
);

CREATE TABLE IF NOT EXISTS proveedor_paquete (
  id_proveedor INT NOT NULL,
  id_paquete_prov INT NOT NULL,
  precio_referencial DECIMAL(12,2) NOT NULL DEFAULT 0,
  tiempo_entrega_dias INT DEFAULT 3,
  PRIMARY KEY (id_proveedor, id_paquete_prov),
  CONSTRAINT fk_pp_proveedor FOREIGN KEY (id_proveedor) REFERENCES proveedor(id_proveedor),
  CONSTRAINT fk_pp_paquete FOREIGN KEY (id_paquete_prov) REFERENCES paquete_proveedor(id_paquete_prov)
);

CREATE TABLE IF NOT EXISTS factura_detalle (
  id_factura INT NOT NULL,
  id_paquete_prov INT NOT NULL,
  cantidad INT NOT NULL,
  precio_paquete DECIMAL(12,2) NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (id_factura, id_paquete_prov),
  CONSTRAINT fk_fd_factura FOREIGN KEY (id_factura) REFERENCES factura(id_factura) ON DELETE CASCADE,
  CONSTRAINT fk_fd_paquete FOREIGN KEY (id_paquete_prov) REFERENCES paquete_proveedor(id_paquete_prov)
);

CREATE TABLE IF NOT EXISTS paquete_proveedor_material (
  id_paquete_prov INT NOT NULL,
  id_material INT NOT NULL,
  cantidad_mate DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (id_paquete_prov, id_material),
  CONSTRAINT fk_ppm_paquete FOREIGN KEY (id_paquete_prov) REFERENCES paquete_proveedor(id_paquete_prov) ON DELETE CASCADE,
  CONSTRAINT fk_ppm_material FOREIGN KEY (id_material) REFERENCES material(id_material)
);

CREATE TABLE IF NOT EXISTS producto_material (
  id_producto INT NOT NULL,
  id_material INT NOT NULL,
  cantidad_requerida DECIMAL(12,2) NOT NULL,
  unidad_medida VARCHAR(30),
  PRIMARY KEY (id_producto, id_material),
  CONSTRAINT fk_pm_producto FOREIGN KEY (id_producto) REFERENCES producto(id_producto) ON DELETE CASCADE,
  CONSTRAINT fk_pm_material FOREIGN KEY (id_material) REFERENCES material(id_material)
);

CREATE TABLE IF NOT EXISTS paquete_producto_detalle (
  id_paquete_prod INT NOT NULL,
  id_producto INT NOT NULL,
  cantidad_prod INT NOT NULL,
  PRIMARY KEY (id_paquete_prod, id_producto),
  CONSTRAINT fk_ppd_paquete FOREIGN KEY (id_paquete_prod) REFERENCES paquete_producto(id_paquete_prod) ON DELETE CASCADE,
  CONSTRAINT fk_ppd_producto FOREIGN KEY (id_producto) REFERENCES producto(id_producto)
);

CREATE TABLE IF NOT EXISTS cotizacion_detalle (
  id_cotizacion INT NOT NULL,
  id_producto INT NOT NULL,
  cantidad INT NOT NULL,
  precio_unitario DECIMAL(12,2) NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (id_cotizacion, id_producto),
  CONSTRAINT fk_cd_cotizacion FOREIGN KEY (id_cotizacion) REFERENCES cotizacion(id_cotizacion) ON DELETE CASCADE,
  CONSTRAINT fk_cd_producto FOREIGN KEY (id_producto) REFERENCES producto(id_producto)
);

CREATE TABLE IF NOT EXISTS movimiento_detalle (
  id_movimiento_det INT AUTO_INCREMENT PRIMARY KEY,
  id_movimiento INT NOT NULL,
  id_material INT NULL,
  id_producto INT NULL,
  cantidad DECIMAL(12,2) NOT NULL,
  costo_unitario DECIMAL(12,2) DEFAULT 0,
  CONSTRAINT fk_md_movimiento FOREIGN KEY (id_movimiento) REFERENCES movimiento(id_movimiento) ON DELETE CASCADE,
  CONSTRAINT fk_md_material FOREIGN KEY (id_material) REFERENCES material(id_material),
  CONSTRAINT fk_md_producto FOREIGN KEY (id_producto) REFERENCES producto(id_producto),
  CONSTRAINT chk_md_item CHECK (
    (id_material IS NOT NULL AND id_producto IS NULL) OR
    (id_material IS NULL AND id_producto IS NOT NULL)
  )
);
