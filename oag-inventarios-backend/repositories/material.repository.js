const pool = require('../database/connection');

async function findAllCategorias() {
  const [rows] = await pool.query('SELECT * FROM categoria ORDER BY nombre');
  return rows;
}

async function createCategoria({ nombre, descripcion }) {
  const [res] = await pool.query('INSERT INTO categoria (nombre, descripcion) VALUES (?, ?)', [nombre, descripcion || '']);
  const [rows] = await pool.query('SELECT * FROM categoria WHERE id_categoria = ?', [res.insertId]);
  return rows[0];
}

async function findAllMateriales() {
  const [rows] = await pool.query(`
    SELECT m.*, c.nombre AS categoria_nombre
    FROM material m
    INNER JOIN categoria c ON c.id_categoria = m.id_categoria
    WHERE m.estado = 1
    ORDER BY m.id_material DESC
  `);
  return rows;
}

async function createMaterial({ codigo, nombre, descripcion, unidad_medida, stock_actual, stock_minimo, id_categoria }) {
  const [res] = await pool.query(`
    INSERT INTO material (codigo, nombre, descripcion, unidad_medida, stock_actual, stock_minimo, id_categoria)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [codigo, nombre, descripcion || '', unidad_medida, Number(stock_actual) || 0, Number(stock_minimo) || 10, id_categoria]);

  const [rows] = await pool.query(`
    SELECT m.*, c.nombre AS categoria_nombre
    FROM material m
    INNER JOIN categoria c ON c.id_categoria = m.id_categoria
    WHERE m.id_material = ?
  `, [res.insertId]);
  return rows[0];
}

async function updateMaterial(id, data) {
  await pool.query(`
    UPDATE material
    SET nombre = COALESCE(?, nombre),
        descripcion = COALESCE(?, descripcion),
        unidad_medida = COALESCE(?, unidad_medida),
        stock_minimo = COALESCE(?, stock_minimo),
        id_categoria = COALESCE(?, id_categoria)
    WHERE id_material = ?
  `, [data.nombre, data.descripcion, data.unidad_medida, data.stock_minimo, data.id_categoria, id]);
  const [rows] = await pool.query('SELECT * FROM material WHERE id_material = ?', [id]);
  return rows[0] || null;
}

module.exports = { findAllCategorias, createCategoria, findAllMateriales, createMaterial, updateMaterial };
