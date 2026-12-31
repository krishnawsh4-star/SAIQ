const jwt = require('jsonwebtoken');
const { query } = require('../config/pg');
const { mapUser } = require('../services/pgHelpers');

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied: Authentication token required.',
    });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      success: false,
      message: 'Server authentication is not configured (missing JWT_SECRET).',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { rows } = await query(
      'SELECT id, name, email, role, phone, avatar, is_active, last_login, created_at, updated_at FROM users WHERE id = $1 LIMIT 1',
      [decoded.id]
    );
    const user = mapUser(rows[0]);

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'The user account is no longer active or valid.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session token. Please log in again.',
    });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Role '${req.user ? req.user.role : 'unknown'}' does not have permission to perform this action.`,
      });
    }
    next();
  };
};

module.exports = { protect, authorize };
