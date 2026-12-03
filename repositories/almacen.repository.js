const pool = require('../database/connection');

async function findAll() {
  const [rows] = await pool.query('SELECT * FROM almacen ORDER BY id_almacen');
  return rows;
}

async function create({ nombre, tipo_almacen, ubicacion, capacidad_max }) {
  const [res] = await pool.query(
    'INSERT INTO almacen (nombre, tipo_almacen, ubicacion, capacidad_max) VALUES (?, ?, ?, ?)',
    [nombre, tipo_almacen, ubicacion || '', capacidad_max || 1000]
  );
  const [rows] = await pool.query('SELECT * FROM almacen WHERE id_almacen = ?', [res.insertId]);
  return rows[0];
}

async function getAlertasStock() {
  const [materiales] = await pool.query(`
    SELECT m.id_material AS id, m.codigo, m.nombre, 'MATERIAL (Almacén 1)' AS tipo,
           c.nombre AS categoria, m.unidad_medida, m.stock_actual, m.stock_minimo
    FROM material m
    INNER JOIN categoria c ON c.id_categoria = m.id_categoria
    WHERE m.estado = 1 AND m.stock_actual <= m.stock_minimo
    ORDER BY (m.stock_actual - m.stock_minimo) ASC
  `);

  const [productos] = await pool.query(`
    SELECT p.id_producto AS id, p.codigo, p.nombre, 'PRODUCTO (Almacén 2)' AS tipo,
           'Producto Terminado' AS categoria, 'unidad' AS unidad_medida, p.stock_actual, p.stock_minimo
    FROM producto p
    WHERE p.estado = 1 AND p.stock_actual <= p.stock_minimo
    ORDER BY (p.stock_actual - p.stock_minimo) ASC
  `);

  return [...materiales, ...productos];
}

async function getResumenDashboard() {
  const [[matStats]] = await pool.query(
    'SELECT COUNT(*) AS total_materiales, COALESCE(SUM(stock_actual),0) AS unidades_materiales, SUM(CASE WHEN stock_actual <= stock_minimo THEN 1 ELSE 0 END) AS alertas_materiales FROM material WHERE estado = 1'
  );
  const [[prodStats]] = await pool.query(
    'SELECT COUNT(*) AS total_productos, COALESCE(SUM(stock_actual),0) AS unidades_productos, SUM(CASE WHEN stock_actual <= stock_minimo THEN 1 ELSE 0 END) AS alertas_productos FROM producto WHERE estado = 1'
  );
  const [[movStats]] = await pool.query('SELECT COUNT(*) AS total_movimientos FROM movimiento');
  const [[cotStats]] = await pool.query("SELECT COUNT(*) AS cotizaciones_pendientes FROM cotizacion WHERE estado = 'PENDIENTE'");
  const [[cliStats]] = await pool.query('SELECT COUNT(*) AS total_clientes FROM cliente WHERE estado = 1');

  return {
    almacen1_materiales: matStats,
    almacen2_productos: prodStats,
    total_movimientos: movStats.total_movimientos,
    cotizaciones_pendientes: cotStats.cotizaciones_pendientes,
    total_clientes: cliStats.total_clientes
  };
}

module.exports = { findAll, create, getAlertasStock, getResumenDashboard };
