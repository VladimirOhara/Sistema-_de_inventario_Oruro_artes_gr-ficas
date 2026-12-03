const pool = require('../database/connection');

async function findAll(limit = 50) {
  const [rows] = await pool.query(`
    SELECT m.id_movimiento, m.tipo_movimiento, m.fecha_hora, m.observacion, m.referencia_doc,
           u.nombre_completo AS usuario_nombre, r.nombre_rol AS usuario_rol,
           a.nombre AS almacen_nombre, a.tipo_almacen,
           cl.nombre_razon_social AS cliente_nombre,
           pr.razon_social AS proveedor_nombre,
           md.cantidad, md.costo_unitario,
           COALESCE(mat.nombre, prod.nombre) AS item_nombre,
           CASE WHEN md.id_material IS NOT NULL THEN 'MATERIAL' ELSE 'PRODUCTO' END AS item_tipo
    FROM movimiento m
    INNER JOIN usuario u ON u.id_usuario = m.id_usuario
    INNER JOIN rol r ON r.id_rol = u.id_rol
    INNER JOIN almacen a ON a.id_almacen = m.id_almacen
    LEFT JOIN cliente cl ON cl.id_cliente = m.id_cliente
    LEFT JOIN proveedor pr ON pr.id_proveedor = m.id_proveedor
    LEFT JOIN movimiento_detalle md ON md.id_movimiento = m.id_movimiento
    LEFT JOIN material mat ON mat.id_material = md.id_material
    LEFT JOIN producto prod ON prod.id_producto = md.id_producto
    ORDER BY m.fecha_hora DESC, m.id_movimiento DESC
    LIMIT ?
  `, [Number(limit)]);
  return rows;
}

async function registrarMovimientoTransaccional({
  tipo_movimiento,
  observacion,
  referencia_doc,
  id_usuario,
  id_almacen,
  id_cliente,
  id_proveedor,
  id_material,
  id_producto,
  cantidad,
  costo_unitario
}) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const qty = Number(cantidad);
    const esSalida = tipo_movimiento === 'SALIDA_PRODUCCION' || tipo_movimiento === 'SALIDA_CLIENTE';

    if (id_material) {
      const [[mat]] = await conn.query('SELECT stock_actual, nombre FROM material WHERE id_material = ? FOR UPDATE', [id_material]);
      if (!mat) throw Object.assign(new Error('Material no encontrado'), { status: 404 });
      const nuevoStock = tipo_movimiento === 'AJUSTE'
        ? qty
        : esSalida ? Number(mat.stock_actual) - qty : Number(mat.stock_actual) + qty;
      if (nuevoStock < 0) {
        throw Object.assign(new Error(`Stock insuficiente para ${mat.nombre}. Disponible: ${mat.stock_actual}`), { status: 400 });
      }
      await conn.query('UPDATE material SET stock_actual = ? WHERE id_material = ?', [nuevoStock, id_material]);
    } else if (id_producto) {
      const [[prod]] = await conn.query('SELECT stock_actual, nombre FROM producto WHERE id_producto = ? FOR UPDATE', [id_producto]);
      if (!prod) throw Object.assign(new Error('Producto no encontrado'), { status: 404 });
      const nuevoStock = tipo_movimiento === 'AJUSTE'
        ? qty
        : esSalida ? Number(prod.stock_actual) - qty : Number(prod.stock_actual) + qty;
      if (nuevoStock < 0) {
        throw Object.assign(new Error(`Stock insuficiente para ${prod.nombre}. Disponible: ${prod.stock_actual}`), { status: 400 });
      }
      await conn.query('UPDATE producto SET stock_actual = ? WHERE id_producto = ?', [nuevoStock, id_producto]);
      await conn.query(`
        INSERT INTO almacen_producto (id_almacen, id_producto, stock_actual)
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE stock_actual = VALUES(stock_actual)
      `, [id_almacen, id_producto, nuevoStock]);
    } else {
      throw Object.assign(new Error('Debe especificar un Material o un Producto'), { status: 400 });
    }

    const [movRes] = await conn.query(`
      INSERT INTO movimiento (tipo_movimiento, observacion, referencia_doc, id_usuario, id_almacen, id_cliente, id_proveedor)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [tipo_movimiento, observacion || '', referencia_doc || '', id_usuario, id_almacen, id_cliente || null, id_proveedor || null]);

    const idMov = movRes.insertId;

    await conn.query(`
      INSERT INTO movimiento_detalle (id_movimiento, id_material, id_producto, cantidad, costo_unitario)
      VALUES (?, ?, ?, ?, ?)
    `, [idMov, id_material || null, id_producto || null, qty, Number(costo_unitario) || 0]);

    await conn.commit();
    return { id_movimiento: idMov, tipo_movimiento, cantidad: qty };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function deleteMovimiento(id) {
  const [res] = await pool.query('DELETE FROM movimiento WHERE id_movimiento = ?', [id]);
  return res.affectedRows > 0;
}

module.exports = { findAll, registrarMovimientoTransaccional, deleteMovimiento };
