const bcrypt = require('bcryptjs');
const usuarioRepo = require('../repositories/usuario.repository');
const rolRepo = require('../repositories/rol.repository');
const authService = require('../services/auth.service');

async function getRoles(req, res, next) {
  try { res.json({ ok: true, data: await rolRepo.findAll() }); } catch (err) { next(err); }
}

async function getUsuarios(req, res, next) {
  try { res.json({ ok: true, data: await usuarioRepo.findAll() }); } catch (err) { next(err); }
}

async function createUsuario(req, res, next) {
  try {
    const user = await authService.registerUser(req.body);
    res.status(201).json({ ok: true, data: user, message: 'Usuario creado correctamente' });
  } catch (err) { next(err); }
}

async function updateUsuario(req, res, next) {
  try {
    const payload = { ...req.body };
    if (payload.password && String(payload.password).trim()) {
      payload.password_hash = await bcrypt.hash(String(payload.password).trim(), 10);
    }
    delete payload.password;
    const user = await usuarioRepo.updateUsuario(req.params.id, payload);
    if (!user) return res.status(404).json({ ok: false, message: 'Usuario no encontrado' });
    res.json({ ok: true, data: user, message: 'Usuario actualizado' });
  } catch (err) { next(err); }
}

async function deleteUsuario(req, res, next) {
  try {
    if (Number(req.params.id) === Number(req.user.id_usuario)) {
      return res.status(400).json({ ok: false, message: 'No puedes eliminar tu propia cuenta activa' });
    }
    const result = await usuarioRepo.removeUsuario(req.params.id);
    if (!result.deleted) return res.status(404).json({ ok: false, message: 'Usuario no encontrado' });
    res.json({
      ok: true,
      message: result.soft
        ? 'Usuario desactivado (tiene movimientos históricos registrados)'
        : 'Usuario eliminado correctamente'
    });
  } catch (err) { next(err); }
}

module.exports = { getRoles, getUsuarios, createUsuario, updateUsuario, deleteUsuario };
