const movimientoRepo = require('../repositories/movimiento.repository');

async function listarMovimientos(limit) {
  return movimientoRepo.findAll(limit);
}

async function crearMovimiento(data, user) {
  const tiposValidos = ['ENTRADA', 'SALIDA_PRODUCCION', 'SALIDA_CLIENTE', 'AJUSTE'];
  if (!tiposValidos.includes(data.tipo_movimiento)) {
    throw Object.assign(new Error('Tipo de movimiento inválido'), { status: 400 });
  }
  if (!data.id_almacen || !data.cantidad || Number(data.cantidad) <= 0) {
    throw Object.assign(new Error('Almacén y cantidad positiva son obligatorios'), { status: 400 });
  }
  if (!data.id_material && !data.id_producto) {
    throw Object.assign(new Error('Debe seleccionar un material o un producto'), { status: 400 });
  }

  return movimientoRepo.registrarMovimientoTransaccional({
    ...data,
    id_usuario: user.id_usuario
  });
}

module.exports = { listarMovimientos, crearMovimiento };
