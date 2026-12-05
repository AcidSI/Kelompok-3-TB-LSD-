const AppError = require('../lib/errors');

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHENTICATED', 'Autentikasi wajib dilakukan.'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'Role tidak memiliki akses ke endpoint ini.'));
    }

    return next();
  };
}

module.exports = authorize;
