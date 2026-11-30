const pool = require('../database/connection');

async function findAll() {
  const [rows] = await pool.query(`
    SELECT u.id_usuario, u.nombre_completo, u.username, u.email, u.telefono,
           u.estado, u.creado_en, u.id_rol, r.nombre_rol AS rol
    FROM usuario u
    INNER JOIN rol r ON r.id_rol = u.id_rol
    ORDER BY u.id_usuario DESC
  `);
  return rows;
}

async function findByUsernameOrEmail(identifier) {
  const [rows] = await pool.query(`
    SELECT u.*, r.nombre_rol AS rol
    FROM usuario u
    INNER JOIN rol r ON r.id_rol = u.id_rol
    WHERE u.username = ? OR u.email = ?
    LIMIT 1
  `, [identifier, identifier]);
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await pool.query(`
    SELECT u.id_usuario, u.nombre_completo, u.username, u.email, u.telefono,
           u.estado, u.creado_en, u.id_rol, r.nombre_rol AS rol
    FROM usuario u
    INNER JOIN rol r ON r.id_rol = u.id_rol
    WHERE u.id_usuario = ?
  `, [id]);
  return rows[0] || null;
}

async function create({ nombre_completo, username, email, password_hash, telefono, id_rol }) {
  const [result] = await pool.query(`
    INSERT INTO usuario (nombre_completo, username, email, password_hash, telefono, id_rol)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [nombre_completo, username, email, password_hash, telefono || null, id_rol]);
  return findById(result.insertId);
}

async function updateRoleAndStatus(id, { id_rol, estado, nombre_completo, telefono }) {
  const fields = [];
  const params = [];
  if (id_rol !== undefined) { fields.push('id_rol = ?'); params.push(id_rol); }
  if (estado !== undefined) { fields.push('estado = ?'); params.push(estado ? 1 : 0); }
  if (nombre_completo !== undefined) { fields.push('nombre_completo = ?'); params.push(nombre_completo); }
  if (telefono !== undefined) { fields.push('telefono = ?'); params.push(telefono); }
  if (!fields.length) return findById(id);

  params.push(id);
  await pool.query(`UPDATE usuario SET ${fields.join(', ')} WHERE id_usuario = ?`, params);
  return findById(id);
}

module.exports = { findAll, findByUsernameOrEmail, findById, create, updateRoleAndStatus };
