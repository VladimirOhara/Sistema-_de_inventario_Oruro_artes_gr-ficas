const usuarioRepo = require('../repositories/usuario.repository');
const rolRepo = require('../repositories/rol.repository');
const authService = require('../services/auth.service');

async function getRoles(req, res, next) {
  try {
    const roles = await rolRepo.findAll();
    res.json({ ok: true, data: roles });
  } catch (err) {
    next(err);
  }
}

async function getUsuarios(req, res, next) {
  try {
    const usuarios = await usuarioRepo.findAll();
    res.json({ ok: true, data: usuarios });
  } catch (err) {
    next(err);
  }
}

async function createUsuario(req, res, next) {
  try {
    const user = await authService.registerUser(req.body);
    res.status(201).json({ ok: true, data: user, message: 'Usuario creado correctamente' });
  } catch (err) {
    next(err);
  }
}

async function updateUsuario(req, res, next) {
  try {
    const user = await usuarioRepo.updateRoleAndStatus(req.params.id, req.body);
    if (!user) return res.status(404).json({ ok: false, message: 'Usuario no encontrado' });
    res.json({ ok: true, data: user, message: 'Usuario actualizado' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getRoles, getUsuarios, createUsuario, updateUsuario };
