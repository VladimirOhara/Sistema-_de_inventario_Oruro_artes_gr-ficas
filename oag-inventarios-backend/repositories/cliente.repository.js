const pool = require('../database/connection');

async function findAllClientes() {
  const [rows] = await pool.query('SELECT * FROM cliente WHERE estado = 1 ORDER BY id_cliente DESC');
  return rows;
}

async function createCliente({ nit_ci, nombre_razon_social, telefono, email, direccion }) {
  const [res] = await pool.query(`
    INSERT INTO cliente (nit_ci, nombre_razon_social, telefono, email, direccion)
    VALUES (?, ?, ?, ?, ?)
  `, [nit_ci, nombre_razon_social, telefono || '', email || '', direccion || '']);
  const [rows] = await pool.query('SELECT * FROM cliente WHERE id_cliente = ?', [res.insertId]);
  return rows[0];
}

async function findAllCotizaciones() {
  const [rows] = await pool.query(`
    SELECT c.*, cl.nombre_razon_social AS cliente_nombre
    FROM cotizacion c
    INNER JOIN cliente cl ON cl.id_cliente = c.id_cliente
    ORDER BY c.id_cotizacion DESC
  `);
  return rows;
}

async function createCotizacion({ codigo_cotizacion, fecha_emision, fecha_plazo, estado, observaciones, id_cliente, detalles }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let total = 0;
    const items = Array.isArray(detalles) ? detalles : [];
    for (const d of items) {
      total += Number(d.cantidad) * Number(d.precio_unitario);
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

async function updateEstadoCotizacion(id, estado) {
  await pool.query('UPDATE cotizacion SET estado = ? WHERE id_cotizacion = ?', [estado, id]);
  const [rows] = await pool.query('SELECT * FROM cotizacion WHERE id_cotizacion = ?', [id]);
  return rows[0] || null;
}

module.exports = {
  findAllClientes,
  createCliente,
  findAllCotizaciones,
  createCotizacion,
  updateEstadoCotizacion
};
