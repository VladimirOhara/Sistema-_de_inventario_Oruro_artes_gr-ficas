const pool = require('../database/connection');

async function findAllProveedores() {
  const [rows] = await pool.query('SELECT * FROM proveedor WHERE estado = 1 ORDER BY id_proveedor DESC');
  return rows;
}

async function createProveedor({ nit, razon_social, contacto_nombre, telefono, email, direccion }) {
  const [res] = await pool.query(`
    INSERT INTO proveedor (nit, razon_social, contacto_nombre, telefono, email, direccion)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [nit, razon_social, contacto_nombre || '', telefono || '', email || '', direccion || '']);
  const [rows] = await pool.query('SELECT * FROM proveedor WHERE id_proveedor = ?', [res.insertId]);
  return rows[0];
}

async function updateProveedor(id, data) {
  await pool.query(`
    UPDATE proveedor
    SET nit = COALESCE(?, nit),
        razon_social = COALESCE(?, razon_social),
        contacto_nombre = COALESCE(?, contacto_nombre),
        telefono = COALESCE(?, telefono),
        email = COALESCE(?, email),
        direccion = COALESCE(?, direccion)
    WHERE id_proveedor = ?
  `, [data.nit ?? null, data.razon_social ?? null, data.contacto_nombre ?? null, data.telefono ?? null, data.email ?? null, data.direccion ?? null, id]);
  const [rows] = await pool.query('SELECT * FROM proveedor WHERE id_proveedor = ?', [id]);
  return rows[0] || null;
}

async function deleteProveedor(id) {
  try {
    const [res] = await pool.query('DELETE FROM proveedor WHERE id_proveedor = ?', [id]);
    return { deleted: res.affectedRows > 0, soft: false };
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      await pool.query('UPDATE proveedor SET estado = 0 WHERE id_proveedor = ?', [id]);
      return { deleted: true, soft: true };
    }
    throw err;
  }
}

async function findAllPaquetes() {
  const [rows] = await pool.query(`
    SELECT pp.*,
           COALESCE(app.stock_actual, 0) AS stock_almacen,
           a.nombre AS almacen_nombre
    FROM paquete_proveedor pp
    LEFT JOIN almacen_paquete_proveedor app ON app.id_paquete_prov = pp.id_paquete_prov
    LEFT JOIN almacen a ON a.id_almacen = app.id_almacen
    ORDER BY pp.id_paquete_prov DESC
  `);
  return rows;
}

async function createPaquete({ codigo_lote, nombre_paquete, descripcion, fecha_ingreso, fecha_vencimiento, id_almacen, stock_inicial, id_proveedor, precio_referencial, materiales }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [res] = await conn.query(`
      INSERT INTO paquete_proveedor (codigo_lote, nombre_paquete, descripcion, fecha_ingreso, fecha_vencimiento)
      VALUES (?, ?, ?, ?, ?)
    `, [codigo_lote, nombre_paquete, descripcion || '', fecha_ingreso, fecha_vencimiento || null]);

    const idPaq = res.insertId;
    if (id_almacen) {
      await conn.query('INSERT INTO almacen_paquete_proveedor (id_almacen, id_paquete_prov, stock_actual) VALUES (?, ?, ?)', [id_almacen, idPaq, Number(stock_inicial) || 1]);
    }
    if (id_proveedor) {
      await conn.query('INSERT INTO proveedor_paquete (id_proveedor, id_paquete_prov, precio_referencial) VALUES (?, ?, ?)', [id_proveedor, idPaq, Number(precio_referencial) || 0]);
    }
    if (Array.isArray(materiales)) {
      for (const m of materiales) {
        if (m.id_material && m.cantidad_mate > 0) {
          await conn.query('INSERT INTO paquete_proveedor_material (id_paquete_prov, id_material, cantidad_mate) VALUES (?, ?, ?)', [idPaq, m.id_material, Number(m.cantidad_mate)]);
        }
      }
    }

    await conn.commit();
    const [rows] = await pool.query('SELECT * FROM paquete_proveedor WHERE id_paquete_prov = ?', [idPaq]);
    return rows[0];
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function findAllFacturas() {
  const [rows] = await pool.query(`
    SELECT f.*, p.razon_social AS proveedor_nombre
    FROM factura f
    INNER JOIN proveedor p ON p.id_proveedor = f.id_proveedor
    ORDER BY f.id_factura DESC
  `);
  return rows;
}

async function createFactura({ numero_factura, codigo_autorizacion, fecha_emision, estado, id_proveedor, detalles }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let total = 0;
    const validDetalles = Array.isArray(detalles) ? detalles : [];
    for (const d of validDetalles) {
      total += Number(d.cantidad) * Number(d.precio_paquete);
    }

    const [res] = await conn.query(`
      INSERT INTO factura (numero_factura, codigo_autorizacion, fecha_emision, monto_total, estado, id_proveedor)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [numero_factura, codigo_autorizacion || '', fecha_emision, total, estado || 'EMITIDA', id_proveedor]);

    const idFactura = res.insertId;
    for (const d of validDetalles) {
      const subtotal = Number(d.cantidad) * Number(d.precio_paquete);
      await conn.query(`
        INSERT INTO factura_detalle (id_factura, id_paquete_prov, cantidad, precio_paquete, subtotal)
        VALUES (?, ?, ?, ?, ?)
      `, [idFactura, d.id_paquete_prov, Number(d.cantidad), Number(d.precio_paquete), subtotal]);
    }

    await conn.commit();
    const [rows] = await pool.query(`
      SELECT f.*, p.razon_social AS proveedor_nombre
      FROM factura f
      INNER JOIN proveedor p ON p.id_proveedor = f.id_proveedor
      WHERE f.id_factura = ?
    `, [idFactura]);
    return rows[0];
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function updateFactura(id, { estado, numero_factura }) {
  await pool.query(`
    UPDATE factura
    SET estado = COALESCE(?, estado),
        numero_factura = COALESCE(?, numero_factura)
    WHERE id_factura = ?
  `, [estado ?? null, numero_factura ?? null, id]);
  const [rows] = await pool.query('SELECT * FROM factura WHERE id_factura = ?', [id]);
  return rows[0] || null;
}

async function deleteFactura(id) {
  const [res] = await pool.query('DELETE FROM factura WHERE id_factura = ?', [id]);
  return res.affectedRows > 0;
}

module.exports = {
  findAllProveedores,
  createProveedor,
  updateProveedor,
  deleteProveedor,
  findAllPaquetes,
  createPaquete,
  findAllFacturas,
  createFactura,
  updateFactura,
  deleteFactura
};
