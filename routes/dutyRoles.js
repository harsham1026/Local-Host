const express = require('express');
const { DutyRole, AuditLog } = require('../models');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  try {
    const roles = await DutyRole.find().sort({ duty_role_id: 1 }).lean();
    res.json({ dutyRoles: roles });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('HRMS', 'CSI', 'CPI', 'SI'),
  async (req, res) => {
    try {
      const { required_rank, default_shift, required_personnel, location } = req.body;
      const role = await DutyRole.findById(req.params.id);
      if (!role) {
        return res.status(404).json({ error: 'Duty role not found.' });
      }

      if (required_rank) role.required_rank = required_rank;
      if (default_shift) role.default_shift = default_shift;
      if (location !== undefined) role.location = location.trim();
      if (required_personnel !== undefined) {
        role.required_personnel = Math.max(1, Number(required_personnel));
      }
      await role.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'UPDATE_DUTY_REQUIREMENT',
        target_collection: 'duty_roles',
        target_id: String(role.duty_role_id),
        reason: `Updated ${role.duty_name}: rank=${role.required_rank}, shift=${role.default_shift}, headcount=${role.required_personnel}.`,
        changes: { required_rank, default_shift, required_personnel },
      });

      res.json({ dutyRole: role });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

module.exports = router;
