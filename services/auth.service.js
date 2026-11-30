const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const usuarioRepo = require('../repositories/usuario.repository');
const rolRepo = require('../repositories/rol.repository');

async function login(identifier, password) {
  if (!identifier || !password) {
    throw Object.assign(new Error('Usuario y contraseña requeridos'), { status: 400 });
  }

  const user = await usuarioRepo.findByUsernameOrEmail(identifier);
  if (!user || !user.estado) {
    throw Object.assign(new Error('Credenciales inválidas o usuario inactivo'), { status: 401 });
  }

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    throw Object.assign(new Error('Credenciales inválidas'), { status: 401 });
  }

  const payload = {
    id_usuario: user.id_usuario,
    username: user.username,
    nombre_completo: user.nombre_completo,
    rol: user.rol,
    id_rol: user.id_rol
  };

  const token = jwt.sign(payload, env.jwt.secret, { expiresIn: env.jwt.expiresIn });
  return { token, user: payload };
}

async function registerUser({ nombre_completo, username, email, password, telefono, id_rol }) {
  if (!nombre_completo || !username || !email || !password || !id_rol) {
    throw Object.assign(new Error('Complete todos los campos obligatorios del usuario'), { status: 400 });
  }

  const rol = await rolRepo.findById(id_rol);
  if (!rol) {
    throw Object.assign(new Error('El rol seleccionado no existe'), { status: 400 });
  }

  const password_hash = await bcrypt.hash(password, 10);
  try {
    return await usuarioRepo.create({
      nombre_completo,
      username,
      email,
      password_hash,
      telefono,
      id_rol
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw Object.assign(new Error('El username o email ya está registrado'), { status: 409 });
    }
    throw err;
  }
}

async function ensureDefaultUsers() {
  const defaults = [
    { nombre: 'Administrador General OAG', username: 'admin', email: 'admin@oag.bo', pass: 'admin123', rol: 'ADMIN' },
    { nombre: 'Encargado de Almacenes', username: 'encargado', email: 'encargado@oag.bo', pass: 'encargado123', rol: 'ENCARGADO' },
    { nombre: 'Jefe de Producción', username: 'produccion', email: 'produccion@oag.bo', pass: 'produccion123', rol: 'PRODUCCION' },
    { nombre: 'Ejecutivo de Ventas', username: 'ventas', email: 'ventas@oag.bo', pass: 'ventas123', rol: 'VENTAS' }
  ];

  for (const item of defaults) {
    const existing = await usuarioRepo.findByUsernameOrEmail(item.username);
    if (!existing) {
      const roleRow = await rolRepo.findByName(item.rol);
      if (roleRow) {
        const hash = await bcrypt.hash(item.pass, 10);
        await usuarioRepo.create({
          nombre_completo: item.nombre,
          username: item.username,
          email: item.email,
          password_hash: hash,
          telefono: '2-2440000',
          id_rol: roleRow.id_rol
        });
      }
    }
  }
}

module.exports = { login, registerUser, ensureDefaultUsers };
