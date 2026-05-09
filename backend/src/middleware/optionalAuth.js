const { verifyToken } = require("../utils/jwt");

function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    req.user = null;
    return next();
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = verifyToken(token);
    req.user = { id: decoded.userId };
  } catch (error) {
    req.user = null;
  }

  return next();
}

module.exports = optionalAuth;
