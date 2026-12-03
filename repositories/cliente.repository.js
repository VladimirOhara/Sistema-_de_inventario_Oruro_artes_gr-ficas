const pool = require('../database/connection');

async function findAllClientes() {
  const [rows] = await pool.query(`
    SELECT c.*, u.username
    FROM cliente c
    LEFT JOIN usuario u ON u.id_usuario = c.id_usuario
    WHERE c.estado = 1
    ORDER BY c.id_cliente DESC
  `);
  return rows;
}

async function findByUsuarioId(idUsuario) {
  const [rows] = await pool.query('SELECT * FROM cliente WHERE id_usuario = ? LIMIT 1', [idUsuario]);
  return rows[0] || null;
}

async function findByEmail(email) {
  const [rows] = await pool.query('SELECT * FROM cliente WHERE email = ? LIMIT 1', [email]);
  return rows[0] || null;
}

async function linkUsuarioToCliente(idCliente, idUsuario) {
  await pool.query('UPDATE cliente SET id_usuario = ? WHERE id_cliente = ?', [idUsuario, idCliente]);
}

async function createCliente({ nit_ci, nombre_razon_social, telefono, email, direccion, id_usuario }) {
  const [res] = await pool.query(`
    INSERT INTO cliente (nit_ci, nombre_razon_social, telefono, email, direccion, id_usuario)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [nit_ci, nombre_razon_social, telefono || '', email || '', direccion || '', id_usuario || null]);
  const [rows] = await pool.query('SELECT * FROM cliente WHERE id_cliente = ?', [res.insertId]);
  return rows[0];
}

async function updateCliente(id, data) {
  await pool.query(`
    UPDATE cliente
    SET nit_ci = COALESCE(?, nit_ci),
        nombre_razon_social = COALESCE(?, nombre_razon_social),
        telefono = COALESCE(?, telefono),
        email = COALESCE(?, email),
        direccion = COALESCE(?, direccion)
    WHERE id_cliente = ?
  `, [data.nit_ci ?? null, data.nombre_razon_social ?? null, data.telefono ?? null, data.email ?? null, data.direccion ?? null, id]);
  const [rows] = await pool.query('SELECT * FROM cliente WHERE id_cliente = ?', [id]);
  return rows[0] || null;
}

async function deleteCliente(id) {
  try {
    const [res] = await pool.query('DELETE FROM cliente WHERE id_cliente = ?', [id]);
    return { deleted: res.affectedRows > 0, soft: false };
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      await pool.query('UPDATE cliente SET estado = 0 WHERE id_cliente = ?', [id]);
      return { deleted: true, soft: true };
    }
    throw err;
  }
}

async function findAllCotizaciones() {
  const [rows] = await pool.query(`
    SELECT c.*, cl.nombre_razon_social AS cliente_nombre,
           (ca.id_archivo IS NOT NULL) AS tiene_pdf, ca.nombre_original AS pdf_nombre, ca.tamano_bytes AS pdf_tamano,
           GROUP_CONCAT(CONCAT(p.nombre, ' x', cd.cantidad) SEPARATOR ', ') AS resumen_productos
    FROM cotizacion c
    INNER JOIN cliente cl ON cl.id_cliente = c.id_cliente
    LEFT JOIN cotizacion_archivo ca ON ca.id_cotizacion = c.id_cotizacion
    LEFT JOIN cotizacion_detalle cd ON cd.id_cotizacion = c.id_cotizacion
    LEFT JOIN producto p ON p.id_producto = cd.id_producto
    GROUP BY c.id_cotizacion
    ORDER BY c.id_cotizacion DESC
  `);
  return rows;
}

async function findMisCompras(idCliente) {
  const [cotizaciones] = await pool.query(`
    SELECT c.*, (ca.id_archivo IS NOT NULL) AS tiene_pdf, ca.nombre_original AS pdf_nombre,
           GROUP_CONCAT(CONCAT(p.nombre, ' x', cd.cantidad) SEPARATOR ', ') AS resumen_productos
    FROM cotizacion c
    LEFT JOIN cotizacion_archivo ca ON ca.id_cotizacion = c.id_cotizacion
    LEFT JOIN cotizacion_detalle cd ON cd.id_cotizacion = c.id_cotizacion
    LEFT JOIN producto p ON p.id_producto = cd.id_producto
    WHERE c.id_cliente = ?
    GROUP BY c.id_cotizacion
    ORDER BY c.id_cotizacion DESC
  `, [idCliente]);

  const [paquetes] = await pool.query(`
    SELECT pp.*,
           GROUP_CONCAT(CONCAT(p.nombre, ' x', ppd.cantidad_prod) SEPARATOR ', ') AS productos_paquete
    FROM paquete_producto pp
    LEFT JOIN paquete_producto_detalle ppd ON ppd.id_paquete_prod = pp.id_paquete_prod
    LEFT JOIN producto p ON p.id_producto = ppd.id_producto
    WHERE pp.id_cliente = ?
    GROUP BY pp.id_paquete_prod
    ORDER BY pp.id_paquete_prod DESC
  `, [idCliente]);

  return { cotizaciones, paquetes };
}

async function createCotizacion({ codigo_cotizacion, fecha_emision, fecha_plazo, estado, observaciones, id_cliente, detalles }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let total = 0;
    const items = Array.isArray(detalles) ? detalles : [];
    if (!codigo_cotizacion || !id_cliente || !fecha_emision || !fecha_plazo) {
      throw Object.assign(new Error('Código, cliente y fechas son obligatorios'), { status: 400 });
    }
    // V3.0: el precio SIEMPRE se toma de la base de datos (no se confía en el valor enviado por el navegador).
    for (const d of items) {
      const cant = Number(d.cantidad);
      if (!Number.isInteger(cant) || cant <= 0) throw Object.assign(new Error('La cantidad debe ser un entero mayor a cero'), { status: 400 });
      const [[prod]] = await conn.query('SELECT precio_unitario FROM producto WHERE id_producto = ?', [d.id_producto]);
      if (!prod) throw Object.assign(new Error('Producto de la cotización no encontrado'), { status: 404 });
      d.cantidad = cant;
      d.precio_unitario = Number(prod.precio_unitario);
      total += cant * d.precio_unitario;
    }

    const [res] = await conn.query(`
      INSERT INTO cotizacion (codigo_cotizacion, fecha_emision, fecha_plazo, estado, monto_total, observaciones, id_cliente)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [codigo_cotizacion, fecha_emision, fecha_plazo, estado || 'PENDIENTE', total, observaciones || '', id_cliente]);

    const idCot = res.insertId;
    for (const d of items) {
      const subtotal = Number(d.cantidad) * Number(d.precio_unitario);
      await conn.query(`
        INSERT INTO cotizacion_detalle (id_cotizacion, id_producto, cantidad, precio_unitario, subtotal)
        VALUES (?, ?, ?, ?, ?)
      `, [idCot, d.id_producto, Number(d.cantidad), Number(d.precio_unitario), subtotal]);
    }

    await conn.commit();
    const [rows] = await pool.query(`
      SELECT c.*, cl.nombre_razon_social AS cliente_nombre
      FROM cotizacion c
      INNER JOIN cliente cl ON cl.id_cliente = c.id_cliente
      WHERE c.id_cotizacion = ?
    `, [idCot]);
    return rows[0];
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function registrarCompraCliente({ id_cliente, id_usuario, id_producto, cantidad, observaciones }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const qty = Number(cantidad);
    if (!qty || qty <= 0) {
      throw Object.assign(new Error('La cantidad debe ser mayor a cero'), { status: 400 });
    }

    const [[prod]] = await conn.query('SELECT * FROM producto WHERE id_producto = ? AND estado = 1 FOR UPDATE', [id_producto]);
    if (!prod) throw Object.assign(new Error('Producto no encontrado'), { status: 404 });
    if (Number(prod.stock_actual) < qty) {
      throw Object.assign(new Error(`Stock insuficiente. Disponible: ${prod.stock_actual} unidades`), { status: 400 });
    }

    const subtotal = Number(prod.precio_unitario) * qty;
    const hoy = new Date().toISOString().slice(0, 10);
    const entrega = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
    const suffix = String(Date.now()).slice(-6);
    const codCot = `CMP-${suffix}`;
    const codPaq = `ENT-${suffix}`;

    const [cotRes] = await conn.query(`
      INSERT INTO cotizacion (codigo_cotizacion, fecha_emision, fecha_plazo, estado, monto_total, observaciones, id_cliente)
      VALUES (?, ?, ?, 'APROBADA', ?, ?, ?)
    `, [codCot, hoy, entrega, subtotal, observaciones || 'Compra directa desde el portal de clientes', id_cliente]);

    await conn.query(`
      INSERT INTO cotizacion_detalle (id_cotizacion, id_producto, cantidad, precio_unitario, subtotal)
      VALUES (?, ?, ?, ?, ?)
    `, [cotRes.insertId, id_producto, qty, Number(prod.precio_unitario), subtotal]);

    const [paqRes] = await conn.query(`
      INSERT INTO paquete_producto (codigo_paquete, canti_total, cant_dejada, fecha_entrega, estado_entrega, id_cliente)
      VALUES (?, ?, 0, ?, 'PENDIENTE', ?)
    `, [codPaq, qty, entrega, id_cliente]);

    await conn.query(`
      INSERT INTO paquete_producto_detalle (id_paquete_prod, id_producto, cantidad_prod)
      VALUES (?, ?, ?)
    `, [paqRes.insertId, id_producto, qty]);

    const nuevoStock = Number(prod.stock_actual) - qty;
    await conn.query('UPDATE producto SET stock_actual = ? WHERE id_producto = ?', [nuevoStock, id_producto]);

    const [[alm2]] = await conn.query("SELECT id_almacen FROM almacen WHERE tipo_almacen = 'PRODUCTO_TERMINADO' LIMIT 1");
    const idAlmacen = alm2 ? alm2.id_almacen : 2;
    await conn.query(`
      INSERT INTO almacen_producto (id_almacen, id_producto, stock_actual)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE stock_actual = VALUES(stock_actual)
    `, [idAlmacen, id_producto, nuevoStock]);

    const [movRes] = await conn.query(`
      INSERT INTO movimiento (tipo_movimiento, observacion, referencia_doc, id_usuario, id_almacen, id_cliente)
      VALUES ('SALIDA_CLIENTE', ?, ?, ?, ?, ?)
    `, [`Compra cliente: ${prod.nombre}`, codCot, id_usuario, idAlmacen, id_cliente]);

    await conn.query(`
      INSERT INTO movimiento_detalle (id_movimiento, id_producto, cantidad, costo_unitario)
      VALUES (?, ?, ?, ?)
    `, [movRes.insertId, id_producto, qty, Number(prod.precio_unitario)]);

    await conn.commit();
    return {
      codigo_compra: codCot,
      codigo_entrega: codPaq,
      producto: prod.nombre,
      cantidad: qty,
      monto_total: subtotal
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function updateCotizacion(id, { estado, fecha_plazo, observaciones }) {
  await pool.query(`
    UPDATE cotizacion
    SET estado = COALESCE(?, estado),
        fecha_plazo = COALESCE(?, fecha_plazo),
        observaciones = COALESCE(?, observaciones)
    WHERE id_cotizacion = ?
  `, [estado ?? null, fecha_plazo ?? null, observaciones ?? null, id]);
  const [rows] = await pool.query('SELECT * FROM cotizacion WHERE id_cotizacion = ?', [id]);
  return rows[0] || null;
}

async function deleteCotizacion(id) {
  const [res] = await pool.query('DELETE FROM cotizacion WHERE id_cotizacion = ?', [id]);
  return res.affectedRows > 0;
}

module.exports = {
  findAllClientes,
  findByUsuarioId,
  findByEmail,
  linkUsuarioToCliente,
  createCliente,
  updateCliente,
  deleteCliente,
  findAllCotizaciones,
  findMisCompras,
  createCotizacion,
  registrarCompraCliente,
  updateCotizacion,
  deleteCotizacion
};
