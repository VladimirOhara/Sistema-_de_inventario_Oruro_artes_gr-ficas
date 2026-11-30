const jwt = require('jsonwebtoken');
const env = require('./env');

function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ ok: false, message: 'Token de acceso requerido' });
  }

  try {
    req.user = jwt.verify(token, env.jwt.secret);
    next();
  } catch (err) {
    return res.status(401).json({ ok: false, message: 'Token inválido o expirado' });
  }
}

module.exports = { verifyToken };
