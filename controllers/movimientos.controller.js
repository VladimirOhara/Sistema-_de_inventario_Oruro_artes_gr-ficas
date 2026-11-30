const movService = require('../services/movimiento.service');

async function listar(req, res, next) {
  try {
    const data = await movService.listarMovimientos(req.query.limit || 50);
    res.json({ ok: true, data });
  } catch (err) { next(err); }
}

async function crear(req, res, next) {
  try {
    const data = await movService.crearMovimiento(req.body, req.user);
    res.status(201).json({ ok: true, data, message: 'Movimiento registrado y stock actualizado' });
  } catch (err) { next(err); }
}

module.exports = { listar, crear };
