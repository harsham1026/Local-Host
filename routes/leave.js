const express = require('express');
const {
  LeaveRequest,
  Availability,
  Personnel,
  Rank,
  PoliceStation,
  AuditLog,
} = require('../models');
const { recalculateStationStrengths, getMinimumThresholdCheck } = require('../services/strengthService');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

const APPROVER_RANK_MAP = {
  PC: 'HC',
  WPC: 'HC',
  HC: 'ASI',
  ASI: 'SI',
  SI: 'CPI',
  CPI: 'HRMS',
};

const LEAVE_TO_AVAILABILITY = {
  CL: 'CL',
  EL: 'LEAVE',
  COM_LEAVE: 'LEAVE',
  MEDICAL: 'LEAVE',
  W_OFF: 'W_OFF',
  OOD: 'OOD',
  TRAINING: 'TRAINING',
  ABSENT: 'ABSENT',
};

function normalizeActorRole(role) {
  if (role === 'CSI') return 'CPI';
  if (role === 'SP') return 'HRMS';
  return role;
}

async function resolveAssignedApprover(applicantRank) {
  const targetRank = APPROVER_RANK_MAP[applicantRank] || 'CPI';
  if (targetRank === 'HRMS') {
    const admin = await Personnel.findOne({ service_number: 'CPI-1' });
    return {
      approverDoc: admin,
      approverServiceNo: 'HRMS',
      approverRank: 'HRMS',
    };
  }

  const rankDoc = await Rank.findOne({ abbreviation: targetRank });
  if (!rankDoc) {
    return { approverDoc: null, approverServiceNo: '', approverRank: targetRank };
  }

  const superior = await Personnel.findOne({
    rank_id: rankDoc._id,
    employment_status: 'ACTIVE',
  }).sort({ personnel_id: 1 });

  return {
    approverDoc: superior,
    approverServiceNo: superior ? superior.service_number : `${targetRank}-1`,
    approverRank: targetRank,
  };
}

router.get('/', authenticateToken, async (req, res) => {
  try {
    const [requests, availabilities] = await Promise.all([
      LeaveRequest.find()
        .populate({
          path: 'personnel_id',
          select: 'personnel_id service_number name rank_id',
          populate: { path: 'rank_id', select: 'abbreviation rank_name' },
        })
        .populate('assigned_approver', 'service_number name')
        .populate('approved_by', 'service_number name')
        .sort({ leave_id: -1 })
        .lean(),
      Availability.find()
        .populate({
          path: 'personnel_id',
          select: 'personnel_id service_number name rank_id',
          populate: { path: 'rank_id', select: 'abbreviation' },
        })
        .sort({ availability_id: -1 })
        .lean(),
    ]);

    res.json({ requests, availabilities });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get(
  '/pending-approvals',
  authenticateToken,
  authorizeRoles('HC', 'ASI', 'SI', 'CPI', 'CSI', 'HRMS', 'SP'),
  async (req, res) => {
    try {
      const actorRank = normalizeActorRole(req.user.role);
      const query = {
        approval_status: { $in: ['PENDING', 'FORWARDED_TO_CPI'] },
        personnel_id: { $ne: req.user.id },
      };

      if (actorRank === 'CPI') {
        query.$or = [
          { assigned_approver_rank: 'CPI' },
          { approval_status: 'FORWARDED_TO_CPI' },
        ];
      } else if (actorRank !== 'HRMS') {
        query.assigned_approver_rank = actorRank;
        query.approval_status = 'PENDING';
      }

      const requests = await LeaveRequest.find(query)
        .populate({
          path: 'personnel_id',
          select: 'personnel_id service_number name rank_id',
          populate: { path: 'rank_id', select: 'abbreviation rank_name' },
        })
        .populate('assigned_approver', 'service_number name')
        .sort({ leave_id: -1 })
        .lean();

      res.json({ requests, approverRank: actorRank });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.post('/', authenticateToken, async (req, res) => {
  try {
    const { personnelId, leave_type, start_date, end_date, reason } = req.body;
    if (!personnelId || !leave_type || !start_date || !end_date) {
      return res.status(400).json({ error: 'Personnel, leave type, start date, and end date are required.' });
    }

    const officer = await Personnel.findById(personnelId).populate('rank_id');
    if (!officer) {
      return res.status(404).json({ error: 'Personnel not found.' });
    }

    const applicantRank = officer.rank_id ? officer.rank_id.abbreviation : req.user.rank;
    const { approverDoc, approverServiceNo, approverRank } = await resolveAssignedApprover(applicantRank);

    const lastLeave = await LeaveRequest.findOne().sort({ leave_id: -1 });
    const nextLeaveId = lastLeave ? lastLeave.leave_id + 1 : 1;

    const start = new Date(start_date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(end_date);
    end.setHours(23, 59, 59, 999);
    const numDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));

    const request = await LeaveRequest.create({
      leave_id: nextLeaveId,
      personnel_id: officer._id,
      applicant_service_number: officer.service_number,
      applicant_rank: applicantRank,
      leave_type,
      start_date: start,
      end_date: end,
      num_days: numDays,
      reason: reason || '',
      approval_status: 'PENDING',
      assigned_approver: approverDoc ? approverDoc._id : null,
      assigned_approver_service_number: approverServiceNo,
      assigned_approver_rank: approverRank,
    });

    await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'SUBMIT_LEAVE_REQUEST',
      target_collection: 'leave_requests',
      target_id: String(request.leave_id),
      reason: `${leave_type} (${numDays}d) requested for ${officer.service_number}; routed to ${approverServiceNo} (${approverRank}).`,
      changes: { leave_type, status: 'PENDING', assigned_approver_rank: approverRank },
    });

    res.status(201).json(request);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post(
  '/:id/decision',
  authenticateToken,
  authorizeRoles('HC', 'ASI', 'SI', 'CPI', 'CSI', 'HRMS', 'SP'),
  async (req, res) => {
    try {
      const { decision, rejection_reason } = req.body;
      if (!['APPROVED', 'REJECTED', 'FORWARDED_TO_CPI'].includes(decision)) {
        return res.status(400).json({ error: 'Decision must be APPROVED, REJECTED, or FORWARDED_TO_CPI.' });
      }

      const leaveReq = await LeaveRequest.findById(req.params.id).populate({
        path: 'personnel_id',
        populate: { path: 'rank_id', select: 'abbreviation rank_name' },
      });
      if (!leaveReq) {
        return res.status(404).json({ error: 'Leave request not found.' });
      }

      // 1. Prevent self-approval
      if (leaveReq.personnel_id._id.toString() === req.user.id) {
        return res.status(403).json({ error: 'Officers cannot approve or reject their own leave request.' });
      }

      // 2. Prevent duplicate approvals
      if (!['PENDING', 'FORWARDED_TO_CPI'].includes(leaveReq.approval_status)) {
        return res.status(400).json({ error: `Leave request #${leaveReq.leave_id} is already ${leaveReq.approval_status}.` });
      }

      // 3. Enforce hierarchical approver on backend
      const applicantRank =
        leaveReq.applicant_rank ||
        (leaveReq.personnel_id.rank_id ? leaveReq.personnel_id.rank_id.abbreviation : '');
      const expectedApproverRank =
        leaveReq.approval_status === 'FORWARDED_TO_CPI'
          ? 'CPI'
          : leaveReq.assigned_approver_rank || APPROVER_RANK_MAP[applicantRank];
      const actorRank = normalizeActorRole(req.user.role);

      if (actorRank !== expectedApproverRank) {
        return res.status(403).json({
          error: `Unauthorized: Only the designated ${expectedApproverRank} superior officer can process ${applicantRank} leave requests.`,
        });
      }

      // 4. Require rejection reason on REJECTED
      if (decision === 'REJECTED' && (!rejection_reason || !rejection_reason.trim())) {
        return res.status(400).json({ error: 'A rejection reason is required when rejecting a leave request.' });
      }

      leaveReq.approval_status = decision;
      leaveReq.approved_by = req.user.id;
      leaveReq.approver_designation = req.user.role;
      leaveReq.decision_timestamp = new Date();
      leaveReq.rejection_reason = decision === 'REJECTED' ? rejection_reason.trim() : '';
      await leaveReq.save();

      let thresholdWarning = null;
      if (decision === 'APPROVED') {
        const lastAv = await Availability.findOne().sort({ availability_id: -1 });
        const nextAvId = lastAv ? lastAv.availability_id + 1 : 1;
        const avType = LEAVE_TO_AVAILABILITY[leaveReq.leave_type] || 'LEAVE';

        await Availability.create({
          availability_id: nextAvId,
          personnel_id: leaveReq.personnel_id._id,
          start_date: leaveReq.start_date,
          end_date: leaveReq.end_date,
          availability_type: avType,
          remarks: leaveReq.reason || `${leaveReq.leave_type} approved by ${req.user.service_number}`,
        });

        const station = await PoliceStation.findOne({ station_id: 1 });
        if (station) {
          await recalculateStationStrengths(station._id, new Date());
          const check = await getMinimumThresholdCheck(station._id, new Date());
          if (check.shortfalls.length > 0) {
            thresholdWarning = check;
          }
        }
      }

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: `LEAVE_${decision}`,
        target_collection: 'leave_requests',
        target_id: String(leaveReq.leave_id),
        reason:
          decision === 'REJECTED'
            ? `${leaveReq.leave_type} for ${leaveReq.personnel_id.service_number} REJECTED: ${leaveReq.rejection_reason}`
            : `${leaveReq.leave_type} for ${leaveReq.personnel_id.service_number} marked ${decision} by ${req.user.service_number} (${req.user.role}).`,
        changes: {
          approval_status: decision,
          approver_designation: req.user.role,
          rejection_reason: leaveReq.rejection_reason,
        },
      });

      res.json({ message: `Leave request ${decision.toLowerCase()}.`, leaveReq, thresholdWarning });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

module.exports = router;
