const authService = require('../services/auth.service');
const usuarioRepo = require('../repositories/usuario.repository');

async function login(req, res, next) {
  try {
    const { username, email, password } = req.body;
    const data = await authService.login(username || email, password);
    res.json({ ok: true, data, message: 'Inicio de sesión exitoso' });
  } catch (err) { next(err); }
}

async function register(req, res, next) {
  try {
    const user = await authService.registerUser(req.body);
    res.status(201).json({ ok: true, data: user, message: 'Usuario registrado correctamente' });
  } catch (err) { next(err); }
}

async function registerCliente(req, res, next) {
  try {
    const data = await authService.registerClientePublico(req.body);
    res.status(201).json({ ok: true, data, message: 'Cuenta de cliente creada con éxito' });
  } catch (err) { next(err); }
}

async function me(req, res, next) {
  try {
    const user = await usuarioRepo.findById(req.user.id_usuario);
    if (!user) return res.status(404).json({ ok: false, message: 'Usuario no encontrado' });
    const id_cliente = await authService.resolveClienteIdForUser(user);
    res.json({ ok: true, data: { ...user, id_cliente } });
  } catch (err) { next(err); }
}

module.exports = { login, register, registerCliente, me };
