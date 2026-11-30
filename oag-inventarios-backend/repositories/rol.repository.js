const pool = require('../database/connection');

async function findAll() {
  const [rows] = await pool.query('SELECT * FROM rol ORDER BY id_rol');
  return rows;
}

async function findByName(nombreRol) {
  const [rows] = await pool.query('SELECT * FROM rol WHERE nombre_rol = ?', [nombreRol]);
  return rows[0] || null;
}

async function findById(idRol) {
  const [rows] = await pool.query('SELECT * FROM rol WHERE id_rol = ?', [idRol]);
  return rows[0] || null;
}

module.exports = { findAll, findByName, findById };
