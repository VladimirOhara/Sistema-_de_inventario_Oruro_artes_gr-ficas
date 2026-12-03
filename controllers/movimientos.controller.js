const movService = require('../services/movimiento.service');

async function listar(req, res, next) {
  try {
    res.json({ ok: true, data: await movService.listarMovimientos(req.query.limit || 50) });
  } catch (err) { next(err); }
}

async function crear(req, res, next) {
  try {
    const data = await movService.crearMovimiento(req.body, req.user);
    res.status(201).json({ ok: true, data, message: 'Movimiento registrado y stock actualizado' });
  } catch (err) { next(err); }
}

async function eliminar(req, res, next) {
  try {
    await movService.eliminarMovimiento(req.params.id);
    res.json({ ok: true, message: 'Movimiento eliminado' });
  } catch (err) { next(err); }
}

module.exports = { listar, crear, eliminar };
