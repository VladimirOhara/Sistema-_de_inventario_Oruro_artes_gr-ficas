const materialRepo = require('../repositories/material.repository');

async function listarCategorias(req, res, next) {
  try { res.json({ ok: true, data: await materialRepo.findAllCategorias() }); } catch (err) { next(err); }
}

async function crearCategoria(req, res, next) {
  try {
    const data = await materialRepo.createCategoria(req.body);
    res.status(201).json({ ok: true, data, message: 'Categoría creada' });
  } catch (err) { next(err); }
}

async function listarMateriales(req, res, next) {
  try { res.json({ ok: true, data: await materialRepo.findAllMateriales() }); } catch (err) { next(err); }
}

async function crearMaterial(req, res, next) {
  try {
    const data = await materialRepo.createMaterial(req.body);
    res.status(201).json({ ok: true, data, message: 'Material registrado' });
  } catch (err) { next(err); }
}

async function actualizarMaterial(req, res, next) {
  try {
    const data = await materialRepo.updateMaterial(req.params.id, req.body);
    if (!data) return res.status(404).json({ ok: false, message: 'Material no encontrado' });
    res.json({ ok: true, data, message: 'Material actualizado' });
  } catch (err) { next(err); }
}

async function eliminarMaterial(req, res, next) {
  try {
    const result = await materialRepo.deleteMaterial(req.params.id);
    if (!result.deleted) return res.status(404).json({ ok: false, message: 'Material no encontrado' });
    res.json({ ok: true, message: result.soft ? 'Material archivado (tiene historial)' : 'Material eliminado' });
  } catch (err) { next(err); }
}

module.exports = { listarCategorias, crearCategoria, listarMateriales, crearMaterial, actualizarMaterial, eliminarMaterial };
