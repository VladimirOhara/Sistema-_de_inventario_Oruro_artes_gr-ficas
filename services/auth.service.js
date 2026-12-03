const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const usuarioRepo = require('../repositories/usuario.repository');
const rolRepo = require('../repositories/rol.repository');
const clienteRepo = require('../repositories/cliente.repository');

function signUserToken(user, idCliente = null) {
  const payload = {
    id_usuario: user.id_usuario,
    username: user.username,
    nombre_completo: user.nombre_completo,
    rol: user.rol,
    id_rol: user.id_rol,
    id_cliente: idCliente
  };
  const token = jwt.sign(payload, env.jwt.secret, { expiresIn: env.jwt.expiresIn });
  return { token, user: payload };
}

async function resolveClienteIdForUser(user) {
  if (user.rol !== 'CLIENTE') return null;
  let cli = await clienteRepo.findByUsuarioId(user.id_usuario);
  if (!cli && user.email) {
    cli = await clienteRepo.findByEmail(user.email);
    if (cli && !cli.id_usuario) {
      await clienteRepo.linkUsuarioToCliente(cli.id_cliente, user.id_usuario);
    }
  }
  if (!cli) {
    cli = await clienteRepo.createCliente({
      nit_ci: `CI-${user.id_usuario}${Date.now().toString().slice(-4)}`,
      nombre_razon_social: user.nombre_completo,
      telefono: user.telefono || '',
      email: user.email,
      direccion: 'La Paz, Bolivia',
      id_usuario: user.id_usuario
    });
  }
  return cli.id_cliente;
}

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

  const idCliente = await resolveClienteIdForUser(user);
  return signUserToken(user, idCliente);
}

async function registerUser({ nombre_completo, username, email, password, telefono, id_rol, nit_ci, direccion }) {
  if (!nombre_completo || !username || !email || !password || !id_rol) {
    throw Object.assign(new Error('Complete todos los campos obligatorios del usuario'), { status: 400 });
  }

  if (String(password).length < 8) {
    throw Object.assign(new Error('La contraseña debe tener al menos 8 caracteres'), { status: 400 });
  }
  const rol = await rolRepo.findById(id_rol);
  if (!rol) {
    throw Object.assign(new Error('El rol seleccionado no existe'), { status: 400 });
  }

  const password_hash = await bcrypt.hash(password, 10);
  try {
    const newUser = await usuarioRepo.create({
      nombre_completo,
      username,
      email,
      password_hash,
      telefono,
      id_rol
    });

    if (rol.nombre_rol === 'CLIENTE') {
      await clienteRepo.createCliente({
        nit_ci: nit_ci || `CI-${newUser.id_usuario}${Date.now().toString().slice(-4)}`,
        nombre_razon_social: nombre_completo,
        telefono: telefono || '',
        email,
        direccion: direccion || '',
        id_usuario: newUser.id_usuario
      });
    }
    return newUser;
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw Object.assign(new Error('El usuario, correo o NIT/CI ya está registrado'), { status: 409 });
    }
    throw err;
  }
}

async function registerClientePublico({ nombre_completo, nit_ci, username, email, password, telefono, direccion }) {
  if (!nombre_completo || !nit_ci || !username || !email || !password) {
    throw Object.assign(new Error('Completa nombre, NIT/CI, usuario, correo y contraseña'), { status: 400 });
  }
  const rolCliente = await rolRepo.findByName('CLIENTE');
  if (!rolCliente) {
    throw Object.assign(new Error('El rol CLIENTE no está creado. Ejecuta "npm run init-db".'), { status: 500 });
  }

  const newUser = await registerUser({
    nombre_completo,
    username,
    email,
    password,
    telefono,
    id_rol: rolCliente.id_rol,
    nit_ci,
    direccion
  });

  const idCliente = await resolveClienteIdForUser(newUser);
  return signUserToken(newUser, idCliente);
}

async function ensureDefaultUsers() {
  // V3.0: las cuentas demo (admin123, etc.) solo se crean en desarrollo o si SEED_DEFAULT_USERS=true.
  if (!env.seedDefaultUsers) {
    // En producción: crear UN administrador inicial solo si no hay ninguno y se definió ADMIN_INITIAL_PASSWORD.
    if (!env.adminInitialPassword) return { demo: false };
    if (env.adminInitialPassword.length < 10) throw new Error('ADMIN_INITIAL_PASSWORD debe tener al menos 10 caracteres');
    const adminRole = await rolRepo.findByName('ADMIN');
    if (adminRole && !(await usuarioRepo.findByUsernameOrEmail('admin'))) {
      await usuarioRepo.create({
        nombre_completo: 'Administrador General OAG', username: 'admin', email: 'admin@oag.bo',
        password_hash: await bcrypt.hash(env.adminInitialPassword, 12), telefono: '', id_rol: adminRole.id_rol
      });
    }
    return { demo: false };
  }

  const defaults = [
    { nombre: 'Administrador General OAG', username: 'admin', email: 'admin@oag.bo', pass: 'admin123', rol: 'ADMIN' },
    { nombre: 'Encargado de Almacenes', username: 'encargado', email: 'encargado@oag.bo', pass: 'encargado123', rol: 'ENCARGADO' },
    { nombre: 'Jefe de Producción', username: 'produccion', email: 'produccion@oag.bo', pass: 'produccion123', rol: 'PRODUCCION' },
    { nombre: 'Ejecutivo de Ventas', username: 'ventas', email: 'ventas@oag.bo', pass: 'ventas123', rol: 'VENTAS' },
    { nombre: 'Farmacias Bolivianas S.A.', username: 'cliente', email: 'cliente@oag.bo', pass: 'cliente123', rol: 'CLIENTE' }
  ];

  for (const item of defaults) {
    let existing = await usuarioRepo.findByUsernameOrEmail(item.username);
    if (!existing) {
      const roleRow = await rolRepo.findByName(item.rol);
      if (roleRow) {
        const hash = await bcrypt.hash(item.pass, 10);
        existing = await usuarioRepo.create({
          nombre_completo: item.nombre,
          username: item.username,
          email: item.email,
          password_hash: hash,
          telefono: '70512345',
          id_rol: roleRow.id_rol
        });
      }
    }
    if (existing && existing.rol === 'CLIENTE') {
      await resolveClienteIdForUser(existing);
    }
  }
  return { demo: true };
}

module.exports = { login, registerUser, registerClientePublico, ensureDefaultUsers, resolveClienteIdForUser };
