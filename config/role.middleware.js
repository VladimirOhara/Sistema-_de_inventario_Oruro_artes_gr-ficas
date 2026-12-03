function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.rol)) {
      return res.status(403).json({
        ok: false,
        message: `Acceso denegado. Se requiere rol: ${allowedRoles.join(', ')}`
      });
    }
    next();
  };
}

module.exports = { authorizeRoles };
