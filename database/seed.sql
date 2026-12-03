USE oag_inventarios;

INSERT IGNORE INTO rol (nombre_rol, descripcion) VALUES
  ('ADMIN', 'Administrador general: acceso total, editar y eliminar en todos los módulos'),
  ('ENCARGADO', 'Encargado de Almacenes 1 y 2, compras, facturas, proveedores y alertas de stock'),
  ('PRODUCCION', 'Personal de preprensa, prensa y postprensa: salidas de insumos e ingresos de productos'),
  ('VENTAS', 'Área comercial: gestión de clientes, cotizaciones y entregas de paquetes de producto'),
  ('CLIENTE', 'Cliente externo: acceso simple para ver catálogo, comprar productos y revisar sus entregas');

INSERT IGNORE INTO almacen (nombre, tipo_almacen, ubicacion, capacidad_max) VALUES
  ('Almacén 1 - Materias Primas e Insumos', 'MATERIA_PRIMA', 'Planta Baja - Av. Núñez del Prado N.º 971', 5000),
  ('Almacén 2 - Productos Terminados', 'PRODUCTO_TERMINADO', 'Planta Alta - Despacho y Empaque', 3000);

INSERT IGNORE INTO categoria (nombre, descripcion) VALUES
  ('Papeles', 'Papel couché, bond, obra y cartulinas de impresión offset'),
  ('Tintas Offset', 'Tintas CMYK y barnices para prensas Heidelberg Speedmaster'),
  ('Cartones y Empaques', 'Cartón dúplex, microcorrugado y tapas duras'),
  ('Placas CTP', 'Placas térmicas para preprensa digital');

INSERT IGNORE INTO material (codigo, nombre, descripcion, unidad_medida, stock_actual, stock_minimo, id_categoria) VALUES
  ('MAT-001', 'Papel Couché 150gr (70x100)', 'Resma de 500 pliegos para folletería y catálogos', 'resma', 42, 15, 1),
  ('MAT-002', 'Papel Bond 75gr (66x96)', 'Resma de 500 pliegos para libros y formularios', 'resma', 8, 20, 1),
  ('MAT-003', 'Tinta Offset Cyan 1kg', 'Tinta proceso para Heidelberg Speedmaster 52/74', 'tarro', 5, 8, 2),
  ('MAT-004', 'Tinta Offset Magenta 1kg', 'Tinta proceso para Heidelberg Speedmaster 52/74', 'tarro', 12, 8, 2),
  ('MAT-005', 'Cartón Dúplex 300gr', 'Pliegos para cajas y envases comerciales', 'pliego', 180, 200, 3),
  ('MAT-006', 'Placa Térmica CTP 745x605', 'Caja de 50 placas para preprensa', 'caja', 4, 6, 4);

INSERT IGNORE INTO proveedor (nit, razon_social, contacto_nombre, telefono, email, direccion) VALUES
  ('1020304021', 'Papelera Andina S.A.', 'Ing. Roberto Salazar', '2-2441122', 'ventas@papeleraandina.bo', 'Av. Montes N.º 450, La Paz'),
  ('2030405019', 'Gráfica Insumos Bolivia S.R.L.', 'Lic. Valeria Méndez', '2-2318899', 'pedidos@graficainsumos.bo', 'Calle Potosí N.º 1120, La Paz');

INSERT IGNORE INTO paquete_proveedor (codigo_lote, nombre_paquete, descripcion, fecha_ingreso) VALUES
  ('LOTE-2026-001', 'Pallet Papel Couché 150gr x 20 resmas', 'Lote importado papel brillante', '2026-11-10'),
  ('LOTE-2026-002', 'Pack Tintas CMYK Heidelberg x 12 tarros', 'Juego completo proceso offset', '2026-11-15');

INSERT IGNORE INTO almacen_paquete_proveedor (id_almacen, id_paquete_prov, stock_actual, stock_minimo, ubicacion_estante) VALUES
  (1, 1, 10, 4, 'Estante A-01'),
  (1, 2, 3, 5, 'Estante B-03');

INSERT IGNORE INTO proveedor_paquete (id_proveedor, id_paquete_prov, precio_referencial, tiempo_entrega_dias) VALUES
  (1, 1, 4200.00, 2),
  (2, 2, 1650.00, 3);

INSERT IGNORE INTO paquete_proveedor_material (id_paquete_prov, id_material, cantidad_mate) VALUES
  (1, 1, 20),
  (2, 3, 6),
  (2, 4, 6);

INSERT IGNORE INTO producto (codigo, nombre, descripcion, precio_unitario, stock_actual, stock_minimo) VALUES
  ('PROD-001', 'Catálogo Institucional Full Color (24 pág)', 'Impresión offset couché 150gr con engrapado', 14.50, 250, 100),
  ('PROD-002', 'Caja Plegadiza Dúplex Plastificada', 'Caja impresa con troquel y plastificado mate', 3.80, 40, 100),
  ('PROD-003', 'Afiche Publicitario A3', 'Impresión tiro full color en couché 150gr', 2.20, 500, 150),
  ('PROD-004', 'Tarjetas Personales (Caja x 100)', 'Cartulina couché 300gr con laminado mate', 45.00, 120, 30);

INSERT IGNORE INTO almacen_producto (id_almacen, id_producto, stock_actual, stock_minimo, ubicacion_estante) VALUES
  (2, 1, 250, 100, 'Rack PT-01'),
  (2, 2, 40, 100, 'Rack PT-02'),
  (2, 3, 500, 150, 'Rack PT-03'),
  (2, 4, 120, 30, 'Rack PT-04');

INSERT IGNORE INTO producto_material (id_producto, id_material, cantidad_requerida, unidad_medida) VALUES
  (1, 1, 0.05, 'resma'),
  (1, 3, 0.01, 'tarro'),
  (2, 5, 1.00, 'pliego');

INSERT IGNORE INTO cliente (nit_ci, nombre_razon_social, telefono, email, direccion) VALUES
  ('3040506012', 'Farmacias Bolivianas S.A.', '70512345', 'cliente@oag.bo', 'Av. 16 de Julio, La Paz'),
  ('4050607018', 'Editorial Altamira S.R.L.', '72098765', 'produccion@altamira.bo', 'Zona Sopocachi, La Paz');

INSERT IGNORE INTO factura (numero_factura, codigo_autorizacion, fecha_emision, monto_total, estado, id_proveedor) VALUES
  ('FAC-2026-00101', 'AUT-99887766', '2026-11-10', 8400.00, 'PAGADA', 1);

INSERT IGNORE INTO factura_detalle (id_factura, id_paquete_prov, cantidad, precio_paquete, subtotal) VALUES
  (1, 1, 2, 4200.00, 8400.00);

INSERT IGNORE INTO cotizacion (codigo_cotizacion, fecha_emision, fecha_plazo, estado, monto_total, observaciones, id_cliente) VALUES
  ('COT-2026-001', '2026-11-20', '2026-12-05', 'PENDIENTE', 4350.00, 'Entrega en dos tandas parciales', 1);

INSERT IGNORE INTO cotizacion_detalle (id_cotizacion, id_producto, cantidad, precio_unitario, subtotal) VALUES
  (1, 1, 300, 14.50, 4350.00);

INSERT IGNORE INTO paquete_producto (codigo_paquete, canti_total, cant_dejada, fecha_entrega, estado_entrega, id_cliente) VALUES
  ('PAQ-PROD-001', 300, 150, '2026-12-02', 'PARCIAL', 1);

INSERT IGNORE INTO paquete_producto_detalle (id_paquete_prod, id_producto, cantidad_prod) VALUES
  (1, 1, 300);
