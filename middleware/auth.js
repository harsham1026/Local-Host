const jwt = require('jsonwebtoken');
const { Personnel } = require('../models');

const JWT_SECRET = process.env.JWT_SECRET || 'police360_vinobhanagara_secret_key';

async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const officer = await Personnel.findOne({ personnel_id: decoded.personnel_id })
      .select('token_version account_status')
      .lean();
    if (!officer || officer.account_status === 'INACTIVE') {
      return res.status(403).json({ error: 'Account is inactive or unavailable.' });
    }
    if ((decoded.token_version || 0) !== (officer.token_version || 0)) {
      return res.status(401).json({ error: 'Session expired due to password change. Please log in again.' });
    }
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired session token.' });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${allowedRoles.join(' / ')}.`,
      });
    }
    next();
  };
}

module.exports = {
  JWT_SECRET,
  authenticateToken,
  authorizeRoles,
};
