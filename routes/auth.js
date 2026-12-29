const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Personnel, AuditLog } = require('../models');
const { JWT_SECRET } = require('../middleware/auth');
const { STATIONS } = require('../data/stations');

const router = express.Router();

function detectRoleAndLookup(rawUserId) {
  const normalized = String(rawUserId || '').trim().toUpperCase();

  // 1. Check 10 Circle CPI IDs (e.g. CPI-CITY-SMG-01, CPI-CIR-SGR-01, or CITY-SMG-01)
  const cleanCircleId = normalized.replace(/^CPI-/, '');
  const circleStation = STATIONS.find((s) => s.circleId === cleanCircleId);
  if (circleStation) {
    return {
      role: 'CPI',
      lookupServiceNo: 'CPI-1',
      displayServiceNo: `CPI-${circleStation.circleId}`,
      displayName: `${circleStation.circleName} CPI`,
      stationCode: circleStation.stationCode,
      stationName: `${circleStation.circleName} (${circleStation.circleId})`,
      circleId: circleStation.circleId,
      circleName: circleStation.circleName,
      isDistrictPortalAuth: true,
    };
  }

  // 2. Check all 33 Shivamogga District Station IDs (e.g. SMG-VNB-01, BDV-OTN-01, SGR-TWN-01)
  const cleanStationCode = normalized.replace(/^(SHO-|HEAD-)/, '');
  const stationMatch = STATIONS.find((s) => s.stationCode === cleanStationCode);
  if (stationMatch) {
    const isPI = stationMatch.inChargeRank === 'PI';
    return {
      role: isPI ? 'CSI' : 'SI',
      lookupServiceNo: isPI ? 'CPI-1' : 'SI-1',
      displayServiceNo: stationMatch.stationCode,
      displayName: `${stationMatch.name} (${stationMatch.inChargeRank})`,
      stationCode: stationMatch.stationCode,
      stationName: stationMatch.name,
      circleId: stationMatch.circleId,
      circleName: stationMatch.circleName,
      stationPhone: stationMatch.phone,
      stationEmail: stationMatch.email,
      stationAddress: stationMatch.address,
      isDistrictPortalAuth: true,
    };
  }

  // 3. Standard personnel / rank prefixes
  if (/^(HRMS|SP)(-|\d|$)/.test(normalized)) {
    return { role: 'HRMS', lookupServiceNo: /^(HRMS|SP)$/.test(normalized) ? 'CPI-1' : normalized };
  }
  if (/^CPI(-|\d|$)/.test(normalized)) {
    return { role: 'CPI', lookupServiceNo: normalized === 'CPI' ? 'CPI-1' : normalized };
  }
  if (/^CSI(-|\d|$)/.test(normalized)) {
    return { role: 'CSI', lookupServiceNo: normalized === 'CSI' ? 'CPI-1' : normalized };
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
    const { userId, password, clientMode } = req.body;
    if (!userId || !password) {
      return res.status(400).json({ error: 'Station ID / Service Number and Password are required.' });
    }

    const detected = detectRoleAndLookup(userId);
    if (!detected) {
      return res.status(400).json({
        error:
          clientMode === 'pwa'
            ? 'Unrecognized Officer ID. In the Mobile Field App, enter your individual Service Number (e.g. CPI-1, SI-1, ASI-1, HC-1, PC-1, WPC-1).'
            : 'Unrecognized ID. Use a Station ID (e.g. SMG-VNB-01, BDV-OTN-01, SGR-TWN-01), Circle CPI ID (e.g. CPI-CITY-SMG-01), or Service No (HRMS, SP, SI-1, HC-1, PC-1).',
      });
    }

    const { role, lookupServiceNo } = detected;

    // Option A: In Mobile PWA mode, restrict login strictly to smartphone clients and individual field officer roles
    const PWA_ALLOWED_ROLES = ['CPI', 'SI', 'ASI', 'HC', 'PC', 'WPC'];
    if (clientMode === 'pwa') {
      const ua = String(req.headers['user-agent'] || '');
      const isTabletUA = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua));
      const isPhoneUA = /iPhone|iPod|Windows Phone|BlackBerry|Opera Mini|IEMobile/i.test(ua) || (/Android/i.test(ua) && /Mobile/i.test(ua));
      if (isTabletUA || !isPhoneUA) {
        return res.status(403).json({
          error: 'POLICE360 Mobile App (PWA) runs on smartphones only. On laptops, desktops, and tablets, please use the POLICE360 Web Portal.',
        });
      }
      if (detected.isDistrictPortalAuth || !PWA_ALLOWED_ROLES.includes(role)) {
        return res.status(403).json({
          error:
            'Mobile Field App (PWA) allows only individual officer logins (CPI, SI, ASI, HC, PC, WPC). Station ID and HRMS/SP logins are restricted to the web portal.',
        });
      }
    }

    const user = await Personnel.findOne({ service_number: lookupServiceNo })
      .populate('rank_id')
      .populate('station_id');

    if (!user) {
      return res.status(401).json({ error: `Service Number "${lookupServiceNo}" not found.` });
    }

    if (user.account_status === 'INACTIVE') {
      return res.status(403).json({ error: 'This account has been deactivated. Contact HRMS Admin.' });
    }

    const isDistrictPass = detected.isDistrictPortalAuth && password.trim() === 'ksp@2026';
    const passwordValid = isDistrictPass || (await bcrypt.compare(password, user.password_hash));
    if (!passwordValid) {
      return res.status(401).json({ error: 'Invalid password.' });
    }

    user.last_login = new Date();
    if (!user.login_user_id) {
      user.login_user_id = user.service_number;
    }
    await user.save();

    const rankAbbr = user.rank_id ? user.rank_id.abbreviation : '';

    const tokenPayload = {
      id: user._id.toString(),
      personnel_id: user.personnel_id,
      service_number: detected.displayServiceNo || user.service_number,
      name: detected.displayName || user.name,
      role,
      rank: rankAbbr,
      station_id: user.station_id._id.toString(),
      station_name: detected.stationName || user.police_station_name || user.station_id.station_name,
      station_code: detected.stationCode || 'SMG-VNB-01',
      circle_id: detected.circleId || 'CITY-SMG-01',
      circle_name: detected.circleName || 'Doddapete Circle',
      station_phone: detected.stationPhone || '',
      station_email: detected.stationEmail || '',
      station_address: detected.stationAddress || '',
      account_status: user.account_status || 'ACTIVE',
      token_version: user.token_version || 0,
      last_login: user.last_login,
      is_station_login: Boolean(detected.isDistrictPortalAuth),
    };

    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '12h' });

    await AuditLog.create({
      actor_id: tokenPayload.service_number,
      actor_role: role,
      action: 'USER_LOGIN',
      target_collection: 'personnel',
      target_id: String(user.personnel_id),
      reason: `Authenticated as ${role} at ${tokenPayload.station_name}.`,
      changes: { role, entered_id: String(userId).trim().toUpperCase(), station_code: tokenPayload.station_code },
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
