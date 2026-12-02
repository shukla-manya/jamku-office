function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.userRole || !roles.includes(req.userRole)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    next();
  };
}

function requirePermission(...perms) {
  return (req, res, next) => {
    if (req.userRole === 'admin') return next();
    const set = new Set(req.userPermissions || []);
    const ok = perms.some((p) => set.has(p));
    if (!ok) {
      return res.status(403).json({ message: 'Missing permission' });
    }
    next();
  };
}

module.exports = { requireRole, requirePermission };
