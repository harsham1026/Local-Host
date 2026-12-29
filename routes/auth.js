const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Personnel, AuditLog } = require('../models');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

function detectRoleAndLookup(rawUserId) {
  const normalized = String(rawUserId || '').trim().toUpperCase();
  if (/^(HRMS|SP)(-|\d|$)/.test(normalized)) {
    return { role: 'HRMS', lookupServiceNo: 'CPI-1' };
  }
  if (/^CPI(-|\d|$)/.test(normalized)) {
    return { role: 'CPI', lookupServiceNo: 'CPI-1' };
  }
  if (/^CSI(-|\d|$)/.test(normalized)) {
    return { role: 'CSI', lookupServiceNo: 'CPI-1' };
  }
  if (/^SI(-|\d|$)/.test(normalized)) {
    return { role: 'SI', lookupServiceNo: normalized === 'SI' ? 'SI-1' : normalized };
  }
  if (/^ASI(-|\d|$)/.test(normalized)) {
    return { role: 'ASI', lookupServiceNo: normalized === 'ASI' ? 'ASI-1' : normalized };
  }
  if (/^HC(-|\d|$)/.test(normalized)) {
    return { role: 'HC', lookupServiceNo: normalized === 'HC' ? 'HC-1' : normalized };
  }
  if (/^WPC(-|\d|$)/.test(normalized)) {
    return { role: 'WPC', lookupServiceNo: normalized === 'WPC' ? 'WPC-1' : normalized };
  }
  if (/^PC(-|\d|$)/.test(normalized)) {
    return { role: 'PC', lookupServiceNo: normalized === 'PC' ? 'PC-1' : normalized };
  }
  return null;
}

router.post('/login', async (req, res) => {
  try {
    const { userId, password } = req.body;
    if (!userId || !password) {
      return res.status(400).json({ error: 'Service Number / User ID and Password are required.' });
    }

    const detected = detectRoleAndLookup(userId);
    if (!detected) {
      return res.status(400).json({
        error: 'Unrecognized ID prefix. Use HRMS, SP, CPI-1, CSI, SI-1, ASI-1, HC-1, PC-1, or WPC-1.',
      });
    }

    const { role, lookupServiceNo } = detected;

    const user = await Personnel.findOne({ service_number: lookupServiceNo })
      .populate('rank_id')
      .populate('station_id');

    if (!user) {
      return res.status(401).json({ error: `Service Number "${lookupServiceNo}" not found.` });
    }

    const passwordValid = await bcrypt.compare(password, user.password_hash);
    if (!passwordValid) {
      return res.status(401).json({ error: 'Invalid password.' });
    }

    const rankAbbr = user.rank_id ? user.rank_id.abbreviation : '';

    const tokenPayload = {
      id: user._id.toString(),
      personnel_id: user.personnel_id,
      service_number: user.service_number,
      name: user.name,
      role,
      rank: rankAbbr,
      station_id: user.station_id._id.toString(),
      station_name: user.station_id.station_name,
    };

    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '12h' });

    await AuditLog.create({
      actor_id: user.service_number,
      actor_role: role,
      action: 'USER_LOGIN',
      target_collection: 'personnel',
      target_id: String(user.personnel_id),
      reason: `Authenticated as ${role} at ${user.station_id.station_name}.`,
      changes: { role, entered_id: String(userId).trim().toUpperCase() },
    });

    res.json({ token, user: tokenPayload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post(
  '/register',
  require('../middleware/auth').authenticateToken,
  require('../middleware/auth').authorizeRoles('HRMS', 'SP', 'CPI', 'CSI'),
  (req, res) => {
    res.status(307).json({ message: 'Use POST /api/personnel for account creation.' });
  }
);

module.exports = router;
