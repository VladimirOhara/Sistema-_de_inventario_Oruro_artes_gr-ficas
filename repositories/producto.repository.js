const pool = require('../database/connection');

async function findAllProductos() {
  const [rows] = await pool.query('SELECT * FROM producto WHERE estado = 1 ORDER BY id_producto DESC');
  return rows;
}

async function createProducto({ codigo, nombre, descripcion, precio_unitario, stock_actual, stock_minimo }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [res] = await conn.query(`
      INSERT INTO producto (codigo, nombre, descripcion, precio_unitario, stock_actual, stock_minimo)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [codigo, nombre, descripcion || '', Number(precio_unitario) || 0, Number(stock_actual) || 0, Number(stock_minimo) || 10]);

    const idProd = res.insertId;
    const [[alm2]] = await conn.query("SELECT id_almacen FROM almacen WHERE tipo_almacen = 'PRODUCTO_TERMINADO' LIMIT 1");
    if (alm2) {
      await conn.query(`
        INSERT INTO almacen_producto (id_almacen, id_producto, stock_actual, stock_minimo)
        VALUES (?, ?, ?, ?)
      `, [alm2.id_almacen, idProd, Number(stock_actual) || 0, Number(stock_minimo) || 10]);
    }

    await conn.commit();
    const [rows] = await pool.query('SELECT * FROM producto WHERE id_producto = ?', [idProd]);
    return rows[0];
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function updateProducto(id, data) {
  await pool.query(`
    UPDATE producto
    SET codigo = COALESCE(?, codigo),
        nombre = COALESCE(?, nombre),
        descripcion = COALESCE(?, descripcion),
        precio_unitario = COALESCE(?, precio_unitario),
        stock_actual = COALESCE(?, stock_actual),
        stock_minimo = COALESCE(?, stock_minimo)
    WHERE id_producto = ?
  `, [
    data.codigo ?? null,
    data.nombre ?? null,
    data.descripcion ?? null,
    data.precio_unitario !== undefined ? Number(data.precio_unitario) : null,
    data.stock_actual !== undefined ? Number(data.stock_actual) : null,
    data.stock_minimo !== undefined ? Number(data.stock_minimo) : null,
    id
  ]);

  if (data.stock_actual !== undefined) {
    await pool.query('UPDATE almacen_producto SET stock_actual = ? WHERE id_producto = ?', [Number(data.stock_actual), id]);
  }
  const [rows] = await pool.query('SELECT * FROM producto WHERE id_producto = ?', [id]);
  return rows[0] || null;
}

async function deleteProducto(id) {
  try {
    await pool.query('DELETE FROM almacen_producto WHERE id_producto = ?', [id]);
    const [res] = await pool.query('DELETE FROM producto WHERE id_producto = ?', [id]);
    return { deleted: res.affectedRows > 0, soft: false };
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      await pool.query('UPDATE producto SET estado = 0 WHERE id_producto = ?', [id]);
      return { deleted: true, soft: true };
    }
    throw err;
  }
}

async function getReceta(idProducto) {
  const [rows] = await pool.query(`
    SELECT pm.*, m.codigo, m.nombre AS material_nombre
    FROM producto_material pm
    INNER JOIN material m ON m.id_material = pm.id_material
    WHERE pm.id_producto = ?
  `, [idProducto]);
  return rows;
}

async function addMaterialReceta(idProducto, { id_material, cantidad_requerida, unidad_medida }) {
  await pool.query(`
    INSERT INTO producto_material (id_producto, id_material, cantidad_requerida, unidad_medida)
    VALUES (?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE cantidad_requerida = VALUES(cantidad_requerida), unidad_medida = VALUES(unidad_medida)
  `, [idProducto, id_material, Number(cantidad_requerida), unidad_medida || 'unidad']);
  return getReceta(idProducto);
}

async function findAllPaquetesProducto() {
  const [rows] = await pool.query(`
    SELECT pp.*, c.nombre_razon_social AS cliente_nombre
    FROM paquete_producto pp
    INNER JOIN cliente c ON c.id_cliente = pp.id_cliente
    ORDER BY pp.id_paquete_prod DESC
  `);
  return rows;
}

async function createPaqueteProducto({ codigo_paquete, canti_total, cant_dejada, fecha_entrega, estado_entrega, id_cliente, productos }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const dejada = Number(cant_dejada) || 0;
    const total = Number(canti_total) || 0;
    const estadoAuto = estado_entrega || (dejada >= total && total > 0 ? 'ENTREGADO' : dejada > 0 ? 'PARCIAL' : 'PENDIENTE');

    const [res] = await conn.query(`
      INSERT INTO paquete_producto (codigo_paquete, canti_total, cant_dejada, fecha_entrega, estado_entrega, id_cliente)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [codigo_paquete, total, dejada, fecha_entrega || null, estadoAuto, id_cliente]);

    const idPaq = res.insertId;
    if (Array.isArray(productos)) {
      for (const item of productos) {
        if (item.id_producto && item.cantidad_prod > 0) {
          await conn.query('INSERT INTO paquete_producto_detalle (id_paquete_prod, id_producto, cantidad_prod) VALUES (?, ?, ?)', [idPaq, item.id_producto, Number(item.cantidad_prod)]);
        }
      }
    }

    await conn.commit();
    const [rows] = await pool.query(`
      SELECT pp.*, c.nombre_razon_social AS cliente_nombre
      FROM paquete_producto pp
      INNER JOIN cliente c ON c.id_cliente = pp.id_cliente
      WHERE pp.id_paquete_prod = ?
    `, [idPaq]);
    return rows[0];
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function updateEntregaPaquete(id, { canti_total, cant_dejada, fecha_entrega, estado_entrega }) {
  await pool.query(`
    UPDATE paquete_producto
    SET canti_total = COALESCE(?, canti_total),
        cant_dejada = COALESCE(?, cant_dejada),
        fecha_entrega = COALESCE(?, fecha_entrega),
        estado_entrega = COALESCE(?, estado_entrega)
    WHERE id_paquete_prod = ?
  `, [
    canti_total !== undefined ? Number(canti_total) : null,
    cant_dejada !== undefined ? Number(cant_dejada) : null,
    fecha_entrega ?? null,
    estado_entrega ?? null,
    id
  ]);
  const [rows] = await pool.query('SELECT * FROM paquete_producto WHERE id_paquete_prod = ?', [id]);
  return rows[0] || null;
}

async function deletePaqueteProducto(id) {
  const [res] = await pool.query('DELETE FROM paquete_producto WHERE id_paquete_prod = ?', [id]);
  return res.affectedRows > 0;
}

module.exports = {
  findAllProductos,
  createProducto,
  updateProducto,
  deleteProducto,
  getReceta,
  addMaterialReceta,
  findAllPaquetesProducto,
  createPaqueteProducto,
  updateEntregaPaquete,
  deletePaqueteProducto
};
