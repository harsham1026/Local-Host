const express = require('express');
const {
  Roster,
  DutyAssignment,
  DutyRole,
  PoliceStation,
  Personnel,
  Attendance,
  Availability,
  LeaveRequest,
  Document,
  AuditLog,
} = require('../models');
const { generateSmartRoster, getEligibleRanksForRole } = require('../services/rosterEngine');
const { UNAVAILABLE_TYPES, getMinimumThresholdCheck } = require('../services/strengthService');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { emitOfficerNotify } = require('../services/alertBus');
const { getStationGeo, checkWithinStationLimit } = require('../data/stations');

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  try {
    const roster = await Roster.findOne()
      .sort({ roster_id: -1 })
      .populate('approved_by', 'service_number name')
      .lean();

    if (!roster) {
      return res.json({ roster: null, assignments: [] });
    }

    const assignments = await DutyAssignment.find({ roster_id: roster._id })
      .populate('duty_role_id')
      .populate({
        path: 'personnel_id',
        select: 'personnel_id service_number name gender total_duties night_duties rank_id',
        populate: { path: 'rank_id', select: 'abbreviation rank_name' },
      })
      .sort({ assignment_id: 1 })
      .lean();

    const station = await PoliceStation.findOne({ station_id: 1 }).lean();
    const minimumThresholdCheck = station ? await getMinimumThresholdCheck(station._id, new Date()) : null;

    // Cross-check Attendance & Availability to flag absentee/unavailable slots for replacement
    const todayKey = new Date().toISOString().slice(0, 10);
    const dayStart = new Date(`${todayKey}T00:00:00.000Z`);
    const dayEnd = new Date(`${todayKey}T23:59:59.999Z`);
    const [absentAtts, unavailDocs] = await Promise.all([
      Attendance.find({
        $or: [{ date_key: todayKey }, { duty_date: { $gte: dayStart, $lte: dayEnd } }],
        status: { $in: ['ABSENT', 'ON_LEAVE', 'WEEKLY_OFF'] },
      }).lean(),
      Availability.find({
        availability_type: { $in: UNAVAILABLE_TYPES },
        start_date: { $lte: dayEnd },
        end_date: { $gte: dayStart },
      }).lean(),
    ]);

    const absentReasonMap = new Map();
    for (const a of absentAtts) absentReasonMap.set(a.personnel_id.toString(), a.status);
    for (const u of unavailDocs) absentReasonMap.set(u.personnel_id.toString(), u.availability_type);

    const enrichedAssignments = assignments.map((a) => {
      const pid = a.personnel_id?._id?.toString();
      const absReason = pid ? absentReasonMap.get(pid) : null;
      const needsReplacement = a.assignment_status === 'UNFILLED' || Boolean(absReason);
      return {
        ...a,
        absent_reason: absReason || null,
        needs_replacement: needsReplacement,
      };
    });

    const isOverseer = ['HRMS', 'SP', 'CSI', 'CPI'].includes(String(req.user.role || '').toUpperCase());
    const visibleAssignments = isOverseer
      ? enrichedAssignments
      : enrichedAssignments.filter((a) => a.personnel_id && String(a.personnel_id._id) === String(req.user.id));

    res.json({
      roster,
      scope: isOverseer ? 'ALL' : 'SELF',
      assignments: visibleAssignments,
      minimumThresholdCheck: isOverseer ? minimumThresholdCheck : null,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post(
  '/generate',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CSI', 'CPI'),
  async (req, res) => {
    try {
      const {
        dutyDate,
        rosterType,
        startDate,
        endDate,
        stationName,
        shifts,
        dutyRoleIds,
        geoBeatIds,
        rules,
      } = req.body;

      const roster = await generateSmartRoster({
        dutyDate: dutyDate ? new Date(dutyDate) : new Date(),
        rosterType: rosterType || 'DAILY',
        startDate: startDate || dutyDate || new Date(),
        endDate: endDate || null,
        stationName: stationName || 'Vinobhanagara Police Station',
        shifts: Array.isArray(shifts) && shifts.length ? shifts : null,
        dutyRoleIds: Array.isArray(dutyRoleIds) && dutyRoleIds.length ? dutyRoleIds : null,
        geoBeatIds: Array.isArray(geoBeatIds) && geoBeatIds.length ? geoBeatIds : null,
        rules: rules || {},
        actorId: req.user.service_number,
        actorRole: req.user.role,
      });

      const assignments = await DutyAssignment.find({ roster_id: roster._id })
        .populate('duty_role_id')
        .populate({
          path: 'personnel_id',
          select: 'personnel_id service_number name gender total_duties night_duties rank_id',
          populate: { path: 'rank_id', select: 'abbreviation rank_name' },
        })
        .sort({ duty_date: 1, assignment_id: 1 })
        .lean();

      const minimumThresholdCheck = await getMinimumThresholdCheck(roster.station_id, dutyDate || new Date());
      res.status(201).json({ roster, assignments, minimumThresholdCheck });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }
);

router.post(
  '/:id/propose',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CSI', 'CPI', 'SI'),
  async (req, res) => {
    try {
      const roster = await Roster.findById(req.params.id);
      if (!roster) return res.status(404).json({ error: 'Roster not found.' });
      roster.roster_status = 'PROPOSED';
      await roster.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'PROPOSE_ROSTER',
        target_collection: 'rosters',
        target_id: String(roster.roster_id),
        reason: `Roster #${roster.roster_id} marked PROPOSED for supervisory approval.`,
        changes: { roster_status: 'PROPOSED' },
      });

      res.json({ message: 'Roster submitted as PROPOSED.', roster });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.patch(
  '/assignments/:assignmentId/decision',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CSI', 'CPI', 'SI'),
  async (req, res) => {
    try {
      const { decision, reason } = req.body;
      if (!['APPROVED', 'REJECTED'].includes(decision)) {
        return res.status(400).json({ error: 'Decision must be APPROVED or REJECTED.' });
      }
      const assignment = await DutyAssignment.findById(req.params.assignmentId).populate('personnel_id');
      if (!assignment) return res.status(404).json({ error: 'Duty assignment not found.' });

      const prevStatus = assignment.assignment_status;
      assignment.assignment_status = decision;
      if (reason) assignment.override_reason = String(reason).trim();
      await assignment.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: `ASSIGNMENT_${decision}`,
        target_collection: 'duty_assignments',
        target_id: String(assignment.assignment_id),
        reason: reason || `Assignment #${assignment.assignment_id} ${decision.toLowerCase()} by ${req.user.service_number}.`,
        changes: { previous_status: prevStatus, new_status: decision },
      });

      res.json({ assignment });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Eligible personnel lookup for Edit Duty Assignment modal
router.get(
  '/assignments/:assignmentId/eligible-personnel',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CSI', 'CPI', 'SI'),
  async (req, res) => {
    try {
      const assignment = await DutyAssignment.findById(req.params.assignmentId)
        .populate('duty_role_id')
        .populate('roster_id', 'roster_id roster_status station_id')
        .populate('personnel_id', 'service_number name');
      if (!assignment) {
        return res.status(404).json({ error: 'Duty assignment not found.' });
      }

      const role = assignment.duty_role_id;
      const eligibleRanks = getEligibleRanksForRole(role);
      const requiresFemale = Boolean(role.requires_female || String(role.duty_name || '').toLowerCase().includes('akka'));

      const dayStart = new Date(assignment.duty_date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(assignment.duty_date);
      dayEnd.setHours(23, 59, 59, 999);
      const prevWeekStart = new Date(dayStart);
      prevWeekStart.setDate(dayStart.getDate() - 7);

      const [candidates, availabilities, approvedLeaves, sameDayAssignments, prevWeekNightAssignments] = await Promise.all([
        Personnel.find({
          employment_status: 'ACTIVE',
          account_status: { $ne: 'INACTIVE' },
        })
          .populate('rank_id', 'abbreviation rank_name')
          .lean(),
        Availability.find({
          availability_type: { $in: UNAVAILABLE_TYPES },
          start_date: { $lte: dayEnd },
          end_date: { $gte: dayStart },
        }).lean(),
        LeaveRequest.find({
          approval_status: 'APPROVED',
          start_date: { $lte: dayEnd },
          end_date: { $gte: dayStart },
        }).lean(),
        DutyAssignment.find({
          _id: { $ne: assignment._id },
          duty_date: { $gte: dayStart, $lte: dayEnd },
          shift: assignment.shift,
          personnel_id: { $ne: null },
          assignment_status: { $nin: ['UNFILLED', 'REJECTED'] },
        }).lean(),
        DutyAssignment.find({
          duty_date: { $gte: prevWeekStart, $lt: dayStart },
          shift: 'NIGHT',
          personnel_id: { $ne: null },
          assignment_status: { $nin: ['UNFILLED', 'REJECTED'] },
        }).lean(),
      ]);

      const unavailableIds = new Set([
        ...availabilities.map((a) => a.personnel_id.toString()),
        ...approvedLeaves.map((l) => l.personnel_id.toString()),
      ]);
      const busyIds = new Set(sameDayAssignments.map((a) => a.personnel_id.toString()));
      const prevNightIds = new Set(prevWeekNightAssignments.map((a) => a.personnel_id.toString()));

      const rankCandidates = candidates.filter(
        (c) => c.rank_id && eligibleRanks.includes(c.rank_id.abbreviation) && (!requiresFemale || c.gender === 'Female')
      );
      const avgDuties =
        rankCandidates.length > 0
          ? rankCandidates.reduce((sum, c) => sum + (c.total_duties || 0), 0) / rankCandidates.length
          : 0;

      const eligible = rankCandidates
        .filter((c) => {
          const cid = c._id.toString();
          if (unavailableIds.has(cid)) return false;
          if (busyIds.has(cid)) return false;
          return true;
        })
        .sort((a, b) => (a.total_duties || 0) - (b.total_duties || 0))
        .map((c) => {
          const cid = c._id.toString();
          const workedExtra = (c.total_duties || 0) > avgDuties + 1;
          const prevWeekNight = prevNightIds.has(cid);
          const notices = [];
          if (workedExtra) {
            notices.push(`Worked extra duties (${c.total_duties || 0} vs avg ${Math.round(avgDuties)}) — eligible for rest/excusal`);
          }
          if (prevWeekNight && assignment.shift === 'NIGHT') {
            notices.push('Worked NIGHT shift last week — rotate to DAY shift');
          }
          return {
            _id: c._id,
            personnel_id: c.personnel_id,
            service_number: c.service_number,
            name: c.name,
            rank: c.rank_id.abbreviation,
            availability_status: 'AVAILABLE',
            total_duties: c.total_duties || 0,
            night_duties: c.night_duties || 0,
            worked_extra: workedExtra,
            prev_week_night: prevWeekNight,
            excusal_notice: notices.join(' | '),
          };
        });

      res.json({
        eligible,
        eligibleRanks,
        rosterStatus: assignment.roster_id?.roster_status || 'GENERATED',
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Edit Duty Assignment (validates eligibility, availability, conflicts, and records audit trail)
router.put(
  '/assignments/:assignmentId/edit',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CSI', 'CPI', 'SI'),
  async (req, res) => {
    try {
      const { newPersonnelId, reason } = req.body;
      if (!newPersonnelId) {
        return res.status(400).json({ error: 'Replacement officer must be selected.' });
      }
      if (!reason || !String(reason).trim()) {
        return res.status(400).json({ error: 'A reason for changing the assignment is required.' });
      }

      const assignment = await DutyAssignment.findById(req.params.assignmentId)
        .populate('duty_role_id')
        .populate('roster_id', 'roster_id roster_status')
        .populate('personnel_id', 'service_number name');
      if (!assignment) {
        return res.status(404).json({ error: 'Duty assignment not found.' });
      }

      const isPublished = assignment.roster_id?.roster_status === 'PUBLISHED';
      if (isPublished && !['HRMS', 'SP', 'CPI', 'CSI'].includes(req.user.role)) {
        return res.status(403).json({
          error: 'Published assignments can only be modified by HRMS, SP, or CPI/CSI.',
        });
      }

      const newOfficer = await Personnel.findById(newPersonnelId).populate('rank_id', 'abbreviation rank_name');
      if (!newOfficer || newOfficer.employment_status !== 'ACTIVE' || newOfficer.account_status === 'INACTIVE') {
        return res.status(400).json({ error: 'Selected replacement officer is not active.' });
      }

      const role = assignment.duty_role_id;
      const eligibleRanks = getEligibleRanksForRole(role);
      if (!newOfficer.rank_id || !eligibleRanks.includes(newOfficer.rank_id.abbreviation)) {
        return res.status(400).json({
          error: `Rank mismatch: ${newOfficer.service_number} (${newOfficer.rank_id?.abbreviation || 'N/A'}) is not eligible for ${role.duty_name} (${eligibleRanks.join('/')}).`,
        });
      }

      const requiresFemale = Boolean(role.requires_female || String(role.duty_name || '').toLowerCase().includes('akka'));
      if (requiresFemale && newOfficer.gender !== 'Female') {
        return res.status(400).json({ error: `${role.duty_name} requires a Female officer.` });
      }

      const dayStart = new Date(assignment.duty_date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(assignment.duty_date);
      dayEnd.setHours(23, 59, 59, 999);

      const [unavail, approvedLeave, conflictingShift] = await Promise.all([
        Availability.findOne({
          personnel_id: newOfficer._id,
          availability_type: { $in: UNAVAILABLE_TYPES },
          start_date: { $lte: dayEnd },
          end_date: { $gte: dayStart },
        }).lean(),
        LeaveRequest.findOne({
          personnel_id: newOfficer._id,
          approval_status: 'APPROVED',
          start_date: { $lte: dayEnd },
          end_date: { $gte: dayStart },
        }).lean(),
        DutyAssignment.findOne({
          _id: { $ne: assignment._id },
          personnel_id: newOfficer._id,
          duty_date: { $gte: dayStart, $lte: dayEnd },
          shift: assignment.shift,
          assignment_status: { $nin: ['UNFILLED', 'REJECTED'] },
        }).lean(),
      ]);

      if (unavail || approvedLeave) {
        return res.status(400).json({
          error: `${newOfficer.service_number} is unavailable (${unavail?.availability_type || approvedLeave?.leave_type}) on this date.`,
        });
      }
      if (conflictingShift) {
        return res.status(400).json({
          error: `${newOfficer.service_number} already has a conflicting ${assignment.shift} duty on this date.`,
        });
      }

      const oldOfficerLabel = assignment.personnel_id
        ? `${assignment.personnel_id.service_number} (${assignment.personnel_id.name})`
        : 'UNFILLED';
      const newOfficerLabel = `${newOfficer.service_number} (${newOfficer.name})`;
      const cleanReason = String(reason).trim();

      assignment.personnel_id = newOfficer._id;
      assignment.assignment_status = isPublished ? 'ASSIGNED' : 'OVERRIDDEN';
      assignment.override_reason = cleanReason;
      assignment.allocation_reason =
        `EDITED by ${req.user.service_number} (${req.user.role}) on ${new Date().toISOString().slice(0, 10)}: ` +
        `Replaced ${oldOfficerLabel} with ${newOfficerLabel}. Reason: ${cleanReason}`;
      await assignment.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'EDIT_DUTY_ASSIGNMENT',
        target_collection: 'duty_assignments',
        target_id: String(assignment.assignment_id),
        reason: cleanReason,
        changes: {
          old_officer: oldOfficerLabel,
          new_officer: newOfficerLabel,
          modified_by: req.user.service_number,
          timestamp: new Date().toISOString(),
          published_modification: isPublished,
        },
      });

      if (isPublished) {
        await AuditLog.create({
          actor_id: req.user.service_number,
          actor_role: req.user.role,
          action: 'ROSTER_MODIFICATION_NOTIFICATION',
          target_collection: 'duty_assignments',
          target_id: String(assignment.assignment_id),
          reason: `Published duty ${role.duty_name} (${dayStart.toISOString().slice(0, 10)} ${assignment.shift}) reassigned from ${oldOfficerLabel} to ${newOfficerLabel}.`,
          changes: {
            notified_officers: [
              assignment.personnel_id?.service_number,
              newOfficer.service_number,
            ].filter(Boolean),
          },
        });
      }

      const populated = await DutyAssignment.findById(assignment._id)
        .populate('duty_role_id')
        .populate({
          path: 'personnel_id',
          select: 'personnel_id service_number name gender total_duties night_duties rank_id',
          populate: { path: 'rank_id', select: 'abbreviation rank_name' },
        })
        .lean();

      emitOfficerNotify({
        personnelId: newOfficer._id.toString(),
        serviceNumber: newOfficer.service_number,
        type: 'DUTY_ASSIGNED',
        title: `Duty Updated: ${role.duty_name}`,
        detail: `Assigned for ${dayStart.toISOString().slice(0, 10)} (${assignment.shift} Shift) at ${assignment.duty_location || 'Station Post'} by ${req.user.service_number}.`,
      });

      res.json({
        message: isPublished
          ? 'Published assignment updated and affected personnel notified.'
          : 'Duty assignment updated.',
        assignment: populated,
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.get('/reports', authenticateToken, async (req, res) => {
  try {
    const roster = req.query.rosterId
      ? await Roster.findById(req.query.rosterId).lean()
      : await Roster.findOne().sort({ roster_id: -1 }).lean();

    if (!roster) {
      return res.json({
        roster: null,
        rankAllocation: [],
        nightDistribution: [],
        personnelWorkload: [],
        unfilledDuties: [],
        modificationHistory: [],
      });
    }

    const isOverseer = ['HRMS', 'SP', 'CSI', 'CPI'].includes(String(req.user.role || '').toUpperCase());
    const assignmentFilter = isOverseer
      ? { roster_id: roster._id }
      : { roster_id: roster._id, personnel_id: req.user.id };

    const [assignments, history] = await Promise.all([
      DutyAssignment.find(assignmentFilter)
        .populate('duty_role_id')
        .populate({
          path: 'personnel_id',
          select: 'personnel_id service_number name total_duties night_duties rank_id',
          populate: { path: 'rank_id', select: 'abbreviation rank_name' },
        })
        .sort({ duty_date: 1, assignment_id: 1 })
        .lean(),
      isOverseer
        ? AuditLog.find({
            target_collection: { $in: ['rosters', 'duty_assignments'] },
          })
            .sort({ createdAt: -1 })
            .limit(40)
            .lean()
        : Promise.resolve([]),
    ]);

    const rankMap = new Map();
    const nightMap = new Map();
    const workloadMap = new Map();
    const unfilledDuties = [];

    for (const a of assignments) {
      const reqRank = a.duty_role_id?.required_rank || 'N/A';
      if (!rankMap.has(reqRank)) rankMap.set(reqRank, { rank: reqRank, total: 0, filled: 0, unfilled: 0 });
      const rm = rankMap.get(reqRank);
      rm.total++;
      if (a.assignment_status === 'UNFILLED' || !a.personnel_id) {
        rm.unfilled++;
        unfilledDuties.push({
          duty_date: a.duty_date,
          duty_name: a.duty_role_id?.duty_name || '-',
          shift: a.shift,
          required_rank: reqRank,
          reason: a.allocation_reason,
        });
      } else {
        rm.filled++;
        const svc = a.personnel_id.service_number;
        if (!workloadMap.has(svc)) {
          workloadMap.set(svc, {
            service_number: svc,
            name: a.personnel_id.name,
            rank: a.personnel_id.rank_id?.abbreviation || reqRank,
            roster_duties: 0,
            roster_night_duties: 0,
            total_historical: a.personnel_id.total_duties || 0,
          });
        }
        const wm = workloadMap.get(svc);
        wm.roster_duties++;
        if (a.shift === 'NIGHT') {
          wm.roster_night_duties++;
          nightMap.set(svc, (nightMap.get(svc) || 0) + 1);
        }
      }
    }

    res.json({
      roster,
      rankAllocation: [...rankMap.values()],
      nightDistribution: [...nightMap.entries()].map(([service_number, night_duties]) => ({ service_number, night_duties })),
      personnelWorkload: [...workloadMap.values()].sort((a, b) => b.roster_duties - a.roster_duties),
      unfilledDuties,
      modificationHistory: history,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post(
  '/:id/approve',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CSI', 'CPI', 'SI'),
  async (req, res) => {
    try {
      const roster = await Roster.findById(req.params.id);
      if (!roster) {
        return res.status(404).json({ error: 'Roster not found.' });
      }
      if (roster.roster_status === 'APPROVED' || roster.roster_status === 'PUBLISHED') {
        return res.status(400).json({ error: `Roster is already ${roster.roster_status}.` });
      }

      roster.roster_status = 'APPROVED';
      roster.approved_by = req.user.id;
      roster.approved_at = new Date();
      await roster.save();

      await DutyAssignment.updateMany(
        { roster_id: roster._id, assignment_status: 'PROPOSED' },
        { $set: { assignment_status: 'APPROVED' } }
      );

      const lastDoc = await Document.findOne().sort({ doc_id: -1 });
      const nextDocId = lastDoc ? lastDoc.doc_id + 1 : 1;
      await Document.create({
        doc_id: nextDocId,
        station_id: roster.station_id,
        doc_type: 'ROSTER_PDF',
        title: `Approved Duty Roster #${roster.roster_id} (${new Date(roster.week_start).toISOString().slice(0, 10)})`,
        status: 'APPROVED',
        uploaded_by: req.user.service_number,
        file_url: `/docs/roster-${roster.roster_id}.pdf`,
      });

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'APPROVE_ROSTER',
        target_collection: 'rosters',
        target_id: String(roster.roster_id),
        reason: `Roster #${roster.roster_id} approved by ${req.user.service_number} (${req.user.role}).`,
        changes: { roster_status: 'APPROVED' },
      });

      res.json({ message: 'Roster approved.', roster });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.post(
  '/:id/publish',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CSI', 'CPI', 'SI'),
  async (req, res) => {
    try {
      const roster = await Roster.findById(req.params.id);
      if (!roster) {
        return res.status(404).json({ error: 'Roster not found.' });
      }
      if (roster.roster_status === 'PUBLISHED') {
        return res.status(400).json({ error: 'Roster is already published.' });
      }

      roster.roster_status = 'PUBLISHED';
      if (!roster.approved_by) {
        roster.approved_by = req.user.id;
        roster.approved_at = new Date();
      }
      await roster.save();

      const assignments = await DutyAssignment.find({ roster_id: roster._id }).populate('duty_role_id', 'duty_name');
      for (const a of assignments) {
        if (['PROPOSED', 'APPROVED'].includes(a.assignment_status)) {
          a.assignment_status = 'ASSIGNED';
          await a.save();
        }
        if (a.personnel_id && a.assignment_status !== 'UNFILLED' && a.assignment_status !== 'REJECTED') {
          const inc = a.shift === 'NIGHT' ? { total_duties: 1, night_duties: 1 } : { total_duties: 1 };
          await Personnel.findByIdAndUpdate(a.personnel_id, { $inc: inc });
          emitOfficerNotify({
            personnelId: a.personnel_id.toString(),
            type: 'ROSTER_PUBLISHED',
            title: `Roster #${roster.roster_id} Published: ${a.duty_role_id?.duty_name || 'Duty'}`,
            detail: `${new Date(a.duty_date).toISOString().slice(0, 10)} (${a.shift} Shift) · ${a.duty_location || 'Station Post'}`,
          });
        }
      }

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'PUBLISH_ROSTER',
        target_collection: 'rosters',
        target_id: String(roster.roster_id),
        reason: `Roster #${roster.roster_id} published to station personnel by ${req.user.service_number} (${req.user.role}).`,
        changes: { roster_status: 'PUBLISHED' },
      });

      res.json({ message: 'Roster published.', roster });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.post(
  '/:id/submit-cpi',
  authenticateToken,
  authorizeRoles('SI', 'CSI', 'CPI', 'HRMS'),
  async (req, res) => {
    try {
      const roster = await Roster.findById(req.params.id);
      if (!roster) {
        return res.status(404).json({ error: 'Roster not found.' });
      }
      roster.roster_status = 'PROPOSED';
      await roster.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'SUBMIT_ROSTER_TO_CPI',
        target_collection: 'rosters',
        target_id: String(roster.roster_id),
        reason: `Roster #${roster.roster_id} submitted to CPI-1 for final approval by ${req.user.service_number}.`,
        changes: { roster_status: 'PROPOSED' },
      });

      res.json({ message: 'Roster submitted to CPI-1.', roster });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.post(
  '/assignments/:assignmentId/override',
  authenticateToken,
  authorizeRoles('HRMS', 'CSI', 'CPI', 'SI'),
  async (req, res) => {
    try {
      const { newPersonnelId, reason } = req.body;
      const finalReason = (reason && reason.trim()) || 'Assigned by Station Head';
      if (!newPersonnelId) {
        return res.status(400).json({ error: 'Replacement personnel must be selected.' });
      }

      const assignment = await DutyAssignment.findById(req.params.assignmentId).populate('personnel_id');
      if (!assignment) {
        return res.status(404).json({ error: 'Duty assignment not found.' });
      }

      const newOfficer = await Personnel.findById(newPersonnelId).populate('rank_id');
      if (!newOfficer) {
        return res.status(404).json({ error: 'Replacement personnel not found.' });
      }

      const previousLabel = assignment.personnel_id
        ? assignment.personnel_id.service_number
        : 'UNFILLED';

      assignment.personnel_id = newOfficer._id;
      assignment.assignment_status = 'OVERRIDDEN';
      assignment.override_reason = finalReason;
      assignment.allocation_reason =
        `ASSIGNED by ${req.user.service_number} (${req.user.role}): Replaced ${previousLabel} with ${newOfficer.service_number} (${newOfficer.name}). Note: ${finalReason}`;
      await assignment.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'OVERRIDE_DUTY_ASSIGNMENT',
        target_collection: 'duty_assignments',
        target_id: String(assignment.assignment_id),
        reason: finalReason,
        changes: {
          previous_personnel: previousLabel,
          new_personnel: newOfficer.service_number,
          assignment_status: 'OVERRIDDEN',
        },
      });

      res.json({ message: 'Assignment overridden.', assignment });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.get('/station-limits', authenticateToken, (req, res) => {
  const geo = getStationGeo(req.user.station_code || 'SMG-VNB-01');
  res.json(geo);
});

// Head direct duty assignment (adds a new duty slot to the current/selected date roster)
router.post(
  '/assign',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CSI', 'CPI', 'SI'),
  async (req, res) => {
    try {
      const { dutyRoleId, personnelId, shift, dutyDate, reason, locationName, lat, lng } = req.body;
      if (!dutyRoleId || !personnelId) {
        return res.status(400).json({ error: 'Duty Role and Officer must be selected.' });
      }

      const stationCode = req.user.station_code || 'SMG-VNB-01';
      let parsedLat = null;
      let parsedLng = null;
      if (lat !== undefined && lat !== null && lat !== '' && lng !== undefined && lng !== null && lng !== '') {
        parsedLat = Number(lat);
        parsedLng = Number(lng);
        if (Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) {
          return res.status(400).json({ error: 'Latitude and Longitude must be valid numbers.' });
        }
        const limitCheck = checkWithinStationLimit(stationCode, parsedLat, parsedLng);
        if (!limitCheck.withinLimit) {
          return res.status(400).json({
            error: `Location (${parsedLat.toFixed(4)}, ${parsedLng.toFixed(4)}) is ${limitCheck.distanceMeters}m from ${limitCheck.stationName}, exceeding the ${limitCheck.radiusMeters}m station limit.`,
            limitCheck,
          });
        }
      }

      const [role, officer] = await Promise.all([
        DutyRole.findById(dutyRoleId),
        Personnel.findById(personnelId).populate('rank_id'),
      ]);
      if (!role) return res.status(404).json({ error: 'Duty role not found.' });
      if (!officer) return res.status(404).json({ error: 'Officer not found.' });

      let roster = await Roster.findOne().sort({ roster_id: -1 });
      const targetDate = dutyDate ? new Date(dutyDate) : new Date();
      targetDate.setHours(0, 0, 0, 0);

      if (!roster) {
        const station = await PoliceStation.findOne({ station_id: 1 });
        const weekStart = new Date(targetDate);
        weekStart.setDate(targetDate.getDate() - targetDate.getDay());
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        roster = await Roster.create({
          roster_id: 1,
          station_id: station._id,
          week_start: weekStart,
          week_end: weekEnd,
          roster_status: 'PROPOSED',
        });
      }

      const lastAssign = await DutyAssignment.findOne().sort({ assignment_id: -1 });
      const nextId = lastAssign ? lastAssign.assignment_id + 1 : 1;
      const finalShift = shift || role.default_shift || 'DAY';
      const finalLocation = (locationName && locationName.trim()) || `${req.user.station_name || 'Station'} Jurisdiction`;
      const finalReason = (reason && reason.trim()) || `Directly assigned by ${req.user.service_number} (${req.user.role})`;

      const assignment = await DutyAssignment.create({
        assignment_id: nextId,
        roster_id: roster._id,
        personnel_id: officer._id,
        duty_role_id: role._id,
        duty_date: targetDate,
        shift: finalShift,
        assignment_status: 'ASSIGNED',
        assigned_location: finalLocation,
        assigned_lat: parsedLat,
        assigned_lng: parsedLng,
        allocation_reason: `HEAD ASSIGNMENT by ${req.user.service_number} (${req.user.role}): ${officer.service_number} (${officer.name}) assigned to ${role.duty_name} (${finalShift}) at ${finalLocation}. ${finalReason}`,
      });

      emitOfficerNotify({
        personnelId: officer._id.toString(),
        serviceNumber: officer.service_number,
        type: 'DUTY_ASSIGNED',
        title: `New Duty Assigned: ${role.duty_name}`,
        detail: `${targetDate.toISOString().slice(0, 10)} (${finalShift} Shift) at ${finalLocation} · Assigned by ${req.user.service_number}.`,
      });

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'HEAD_ASSIGN_DUTY',
        target_collection: 'duty_assignments',
        target_id: String(assignment.assignment_id),
        reason: finalReason,
        changes: {
          duty_role: role.duty_name,
          shift: finalShift,
          officer: officer.service_number,
          assigned_location: finalLocation,
          assigned_lat: parsedLat,
          assigned_lng: parsedLng,
        },
      });

      res.status(201).json({ message: 'Duty assigned to officer within station limit.', assignment });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

module.exports = router;
