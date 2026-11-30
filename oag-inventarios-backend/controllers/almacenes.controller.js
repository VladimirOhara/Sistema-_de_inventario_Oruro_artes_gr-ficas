const almacenRepo = require('../repositories/almacen.repository');

async function listar(req, res, next) {
  try {
    const data = await almacenRepo.findAll();
    res.json({ ok: true, data });
  } catch (err) { next(err); }
}

async function crear(req, res, next) {
  try {
    const data = await almacenRepo.create(req.body);
    res.status(201).json({ ok: true, data, message: 'Almacén registrado' });
  } catch (err) { next(err); }
}

async function alertas(req, res, next) {
  try {
    const data = await almacenRepo.getAlertasStock();
    res.json({ ok: true, data });
  } catch (err) { next(err); }
}

async function dashboard(req, res, next) {
  try {
    const [resumen, alertasStock, almacenes] = await Promise.all([
      almacenRepo.getResumenDashboard(),
      almacenRepo.getAlertasStock(),
      almacenRepo.findAll()
    ]);
    res.json({ ok: true, data: { resumen, alertas: alertasStock, almacenes } });
  } catch (err) { next(err); }
}

module.exports = { listar, crear, alertas, dashboard };
