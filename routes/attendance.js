const express = require('express');
const {
  Attendance,
  Personnel,
  DutyAssignment,
  Availability,
  LeaveRequest,
  AuditLog,
} = require('../models');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { UNAVAILABLE_TYPES, recalculateStationStrengths } = require('../services/strengthService');

const router = express.Router();

function getDateBounds(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  const key = d.toISOString().slice(0, 10);
  const start = new Date(`${key}T00:00:00.000Z`);
  const end = new Date(`${key}T23:59:59.999Z`);
  return { key, start, end };
}

function getExpectedVerifierRank(officerRank) {
  const r = String(officerRank || '').toUpperCase();
  if (r === 'PC' || r === 'WPC') return 'HC';
  if (r === 'HC') return 'ASI';
  if (r === 'ASI') return 'SI';
  if (r === 'SI') return 'CPI';
  return 'HRMS';
}

function canVerifyRank(verifierRole, expectedRank) {
  const role = String(verifierRole || '').toUpperCase();
  if (expectedRank === 'HC') return role === 'HC';
  if (expectedRank === 'ASI') return role === 'ASI';
  if (expectedRank === 'SI') return role === 'SI';
  if (expectedRank === 'CPI') return ['CPI', 'CSI'].includes(role);
  if (expectedRank === 'HRMS') return ['HRMS', 'SP'].includes(role);
  return false;
}

// 1. Daily Attendance Dashboard & Register (integrated with Smart Duty Roster & Leaves)
router.get('/register', authenticateToken, async (req, res) => {
  try {
    const { key, start, end } = getDateBounds(req.query.date);
    const { rank, station, status } = req.query;

    const [personnelList, attendanceDocs, dutyAssignments, availabilities, approvedLeaves] = await Promise.all([
      Personnel.find({ employment_status: 'ACTIVE', account_status: { $ne: 'INACTIVE' } })
        .populate('rank_id', 'rank_name abbreviation hierarchy_level')
        .populate('station_id', 'station_name')
        .sort({ personnel_id: 1 })
        .lean(),
      Attendance.find({
        $or: [{ date_key: key }, { duty_date: { $gte: start, $lte: end } }],
      }).lean(),
      DutyAssignment.find({
        duty_date: { $gte: start, $lte: end },
        personnel_id: { $ne: null },
        assignment_status: { $nin: ['UNFILLED', 'REJECTED'] },
      })
        .populate('duty_role_id', 'duty_name duty_category location reporting_point')
        .lean(),
      Availability.find({
        availability_type: { $in: UNAVAILABLE_TYPES },
        start_date: { $lte: end },
        end_date: { $gte: start },
      }).lean(),
      LeaveRequest.find({
        approval_status: 'APPROVED',
        start_date: { $lte: end },
        end_date: { $gte: start },
      }).lean(),
    ]);

    const attByPersonnel = new Map();
    for (const a of attendanceDocs) {
      attByPersonnel.set(a.personnel_id.toString(), a);
    }

    const dutyByPersonnel = new Map();
    for (const d of dutyAssignments) {
      dutyByPersonnel.set(d.personnel_id.toString(), d);
    }

    const leaveByPersonnel = new Map();
    for (const av of availabilities) {
      leaveByPersonnel.set(av.personnel_id.toString(), av.availability_type);
    }
    for (const lv of approvedLeaves) {
      leaveByPersonnel.set(lv.personnel_id.toString(), lv.leave_type);
    }

    let summary = {
      totalPersonnel: 0,
      presentToday: 0,
      absentToday: 0,
      onDuty: 0,
      onApprovedLeave: 0,
      weeklyOff: 0,
      underTraining: 0,
    };

    let records = personnelList.map((p) => {
      const pid = p._id.toString();
      const rankAbbr = p.rank_id?.abbreviation || '';
      const stationName = p.police_station_name || p.station_id?.station_name || 'Vinobhanagara Police Station';
      const att = attByPersonnel.get(pid);
      const duty = dutyByPersonnel.get(pid);
      const unavailType = leaveByPersonnel.get(pid);

      let derivedStatus = 'UNMARKED';
      if (att) {
        derivedStatus = att.status;
      } else if (unavailType) {
        if (unavailType === 'W_OFF') derivedStatus = 'WEEKLY_OFF';
        else if (unavailType === 'TRAINING') derivedStatus = 'TRAINING';
        else if (unavailType === 'OOD') derivedStatus = 'ON_DUTY';
        else if (unavailType === 'ABSENT') derivedStatus = 'ABSENT';
        else derivedStatus = 'ON_LEAVE';
      }

      const assignedDuty =
        (att && att.assigned_duty) ||
        (duty
          ? `${duty.duty_role_id?.duty_name || 'Duty'} (${duty.shift === 'NIGHT' ? 'Night Duty' : duty.shift})`
          : unavailType === 'TRAINING'
            ? 'Training'
            : unavailType
              ? unavailType
              : 'No Roster Slot');

      const assignedLocation =
        (att && att.assigned_location) ||
        (duty ? duty.duty_location || duty.duty_role_id?.location || stationName : stationName);

      const expectedVerifierRank = (att && att.expected_verifier_rank) || getExpectedVerifierRank(rankAbbr);

      return {
        _id: att ? att._id : null,
        attendance_id: att ? att.attendance_id : null,
        personnel_obj_id: p._id,
        personnel_id: p.personnel_id,
        service_number: p.service_number,
        name: p.name,
        rank: rankAbbr,
        station_name: stationName,
        duty_date: key,
        shift: (att && att.shift) || (duty && duty.shift) || 'DAY',
        assigned_duty: assignedDuty,
        assigned_location: assignedLocation,
        status: derivedStatus,
        check_in_time: att ? att.check_in_time : '',
        check_out_time: att ? att.check_out_time : '',
        marked_by: att ? att.marked_by : '-',
        verification_status: att ? att.verification_status : 'PENDING',
        expected_verifier_rank: expectedVerifierRank,
        verified_by: att ? att.verified_by : '',
        verified_at: att ? att.verified_at : null,
        remarks: att ? att.remarks : '',
        history: att ? att.history || [] : [],
        is_persisted: Boolean(att),
      };
    });

    if (rank) records = records.filter((r) => r.rank === rank);
    if (station) records = records.filter((r) => r.station_name.toLowerCase().includes(station.toLowerCase()));

    summary.totalPersonnel = records.length;
    for (const r of records) {
      if (['PRESENT', 'LATE'].includes(r.status)) summary.presentToday++;
      else if (r.status === 'ABSENT') summary.absentToday++;
      else if (['ON_DUTY', 'ON_POST'].includes(r.status)) summary.onDuty++;
      else if (r.status === 'ON_LEAVE') summary.onApprovedLeave++;
      else if (r.status === 'WEEKLY_OFF') summary.weeklyOff++;
      else if (r.status === 'TRAINING') summary.underTraining++;
    }

    if (status) {
      records = records.filter((r) => r.status === status);
    }

    res.json({ date: key, summary, records });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Mark or Edit Daily Attendance (prevents duplicate entries per personnel + date)
router.post(
  '/mark',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI', 'SI', 'ASI', 'HC'),
  async (req, res) => {
    try {
      const {
        personnelId,
        date,
        status,
        shift,
        check_in_time,
        check_out_time,
        assigned_duty,
        assigned_location,
        remarks,
      } = req.body;

      if (!personnelId || !status) {
        return res.status(400).json({ error: 'Personnel and attendance status are required.' });
      }

      const validStatuses = ['PRESENT', 'ABSENT', 'ON_DUTY', 'ON_LEAVE', 'WEEKLY_OFF', 'TRAINING', 'LATE', 'ON_POST'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: `Invalid attendance status: ${status}` });
      }

      const officer = await Personnel.findById(personnelId).populate('rank_id', 'abbreviation');
      if (!officer) {
        return res.status(404).json({ error: 'Personnel record not found.' });
      }

      const { key, start } = getDateBounds(date);
      const expectedVerifierRank = getExpectedVerifierRank(officer.rank_id?.abbreviation);

      let record = await Attendance.findOne({ personnel_id: officer._id, date_key: key });
      const isEdit = Boolean(record);
      const prevStatus = record ? record.status : '';

      if (!record) {
        const lastAtt = await Attendance.findOne().sort({ attendance_id: -1 });
        const nextId = lastAtt ? lastAtt.attendance_id + 1 : 1;
        record = new Attendance({
          attendance_id: nextId,
          personnel_id: officer._id,
          duty_date: start,
          date_key: key,
          shift: shift || 'DAY',
          status,
          assigned_duty: assigned_duty || '',
          assigned_location: assigned_location || '',
          check_in_time: check_in_time || (['PRESENT', 'ON_DUTY', 'LATE'].includes(status) ? '08:00' : ''),
          check_out_time: check_out_time || '',
          marked_by: req.user.service_number,
          expected_verifier_rank: expectedVerifierRank,
          verification_status: 'PENDING',
          remarks: remarks || '',
          history: [
            {
              action: 'MARKED',
              actor_id: req.user.service_number,
              actor_role: req.user.role,
              previous_status: '',
              new_status: status,
              remarks: remarks || '',
              timestamp: new Date(),
            },
          ],
        });
      } else {
        record.status = status;
        if (shift) record.shift = shift;
        if (assigned_duty !== undefined) record.assigned_duty = assigned_duty;
        if (assigned_location !== undefined) record.assigned_location = assigned_location;
        if (check_in_time !== undefined) record.check_in_time = check_in_time;
        if (check_out_time !== undefined) record.check_out_time = check_out_time;
        if (remarks !== undefined) record.remarks = remarks;
        record.marked_by = req.user.service_number;
        record.verification_status = 'PENDING';
        record.verified_by = '';
        record.verified_at = null;
        record.history.push({
          action: 'EDITED',
          actor_id: req.user.service_number,
          actor_role: req.user.role,
          previous_status: prevStatus,
          new_status: status,
          remarks: remarks || '',
          timestamp: new Date(),
        });
      }

      await record.save();

      if (officer.station_id) {
        await recalculateStationStrengths(officer.station_id, start);
      }

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: isEdit ? 'EDIT_ATTENDANCE' : 'MARK_ATTENDANCE',
        target_collection: 'attendances',
        target_id: String(record.attendance_id),
        reason: `${isEdit ? 'Updated' : 'Marked'} ${officer.service_number} as ${status} on ${key}. ${remarks || ''}`.trim(),
        changes: {
          service_number: officer.service_number,
          date_key: key,
          previous_status: prevStatus,
          status,
          check_in_time: record.check_in_time,
          check_out_time: record.check_out_time,
        },
      });

      res.json({ message: `Attendance ${isEdit ? 'updated' : 'marked'} as ${status}.`, record });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 3. Verify Attendance (enforces rank reporting hierarchy)
router.post(
  '/:id/verify',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI', 'SI', 'ASI', 'HC'),
  async (req, res) => {
    try {
      const record = await Attendance.findById(req.params.id).populate({
        path: 'personnel_id',
        select: 'service_number name rank_id',
        populate: { path: 'rank_id', select: 'abbreviation' },
      });
      if (!record) {
        return res.status(404).json({ error: 'Attendance record not found. Mark attendance first.' });
      }

      const officerRank = record.personnel_id?.rank_id?.abbreviation || '';
      const expectedRank = record.expected_verifier_rank || getExpectedVerifierRank(officerRank);

      if (!canVerifyRank(req.user.role, expectedRank)) {
        return res.status(403).json({
          error: `Hierarchy error: ${officerRank || 'Officer'} attendance must be verified by ${expectedRank}.`,
        });
      }

      record.verification_status = 'VERIFIED';
      record.verified_by = req.user.service_number;
      record.verified_at = new Date();
      record.history.push({
        action: 'VERIFIED',
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        previous_status: record.status,
        new_status: record.status,
        remarks: req.body.remarks || `Verified by ${req.user.service_number} (${req.user.role})`,
        timestamp: new Date(),
      });
      await record.save();

      if (officer.station_id) {
        await recalculateStationStrengths(officer.station_id, start);
      }

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'VERIFY_ATTENDANCE',
        target_collection: 'attendances',
        target_id: String(record.attendance_id),
        reason: `Verified ${record.personnel_id?.service_number} attendance (${record.status}) on ${record.date_key}.`,
        changes: {
          verified_by: req.user.service_number,
          expected_verifier_rank: expectedRank,
          status: record.status,
        },
      });

      res.json({ message: 'Attendance verified.', record });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 4. Individual Attendance History & Summary Stats
router.get('/history/:personnelId', authenticateToken, async (req, res) => {
  try {
    const targetId = req.params.personnelId === 'me' ? req.user.id : req.params.personnelId;
    const isOwn = String(targetId) === String(req.user.id);
    const isSupervisor = ['HRMS', 'SP', 'CPI', 'CSI', 'SI', 'ASI', 'HC'].includes(req.user.role);

    if (!isOwn && !isSupervisor) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const officer = await Personnel.findById(targetId)
      .populate('rank_id', 'abbreviation rank_name')
      .populate('station_id', 'station_name')
      .lean();
    if (!officer) {
      return res.status(404).json({ error: 'Personnel not found.' });
    }

    const [records, assignments] = await Promise.all([
      Attendance.find({ personnel_id: officer._id }).sort({ duty_date: -1 }).lean(),
      DutyAssignment.find({
        personnel_id: officer._id,
        assignment_status: { $in: ['ASSIGNED', 'APPROVED', 'OVERRIDDEN'] },
      })
        .populate('duty_role_id', 'duty_category')
        .lean(),
    ]);

    const totalWorkingDays = records.length;
    const presentDays = records.filter((r) => ['PRESENT', 'ON_DUTY', 'ON_POST', 'LATE'].includes(r.status)).length;
    const absentDays = records.filter((r) => r.status === 'ABSENT').length;
    const leaveDays = records.filter((r) => ['ON_LEAVE', 'WEEKLY_OFF', 'TRAINING'].includes(r.status)).length;
    const nightShifts = records.filter((r) => r.shift === 'NIGHT' && ['PRESENT', 'ON_DUTY', 'ON_POST'].includes(r.status)).length;
    const specialDutyDays = assignments.filter((a) => a.duty_role_id?.duty_category === 'SPECIAL_SQUAD').length;
    const attendancePercentage =
      totalWorkingDays > 0 ? Math.round((presentDays / totalWorkingDays) * 100) : 100;

    res.json({
      officer: {
        _id: officer._id,
        service_number: officer.service_number,
        name: officer.name,
        rank: officer.rank_id?.abbreviation || '',
        station_name: officer.police_station_name || officer.station_id?.station_name || '',
      },
      stats: {
        totalWorkingDays,
        presentDays,
        absentDays,
        leaveDays,
        nightShifts,
        specialDutyDays,
        attendancePercentage,
      },
      records,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Attendance Reports (Daily, Weekly, Monthly, Rank-wise, Individual) + CSV/Excel Export
router.get('/reports', authenticateToken, async (req, res) => {
  try {
    const type = req.query.type || 'daily';
    const { key, start, end } = getDateBounds(req.query.date);

    let rangeStart = start;
    let rangeEnd = end;
    if (type === 'weekly') {
      rangeStart = new Date(start);
      rangeStart.setDate(rangeStart.getDate() - 6);
    } else if (type === 'monthly') {
      rangeStart = new Date(start);
      rangeStart.setDate(rangeStart.getDate() - 29);
    }

    const query = { duty_date: { $gte: rangeStart, $lte: rangeEnd } };
    if (type === 'individual' && req.query.personnelId) {
      query.personnel_id = req.query.personnelId;
    }

    const records = await Attendance.find(query)
      .populate({
        path: 'personnel_id',
        select: 'service_number name rank_id',
        populate: { path: 'rank_id', select: 'abbreviation' },
      })
      .sort({ duty_date: -1, attendance_id: -1 })
      .lean();

    const rankMap = new Map();
    for (const r of records) {
      const rk = r.personnel_id?.rank_id?.abbreviation || 'N/A';
      if (!rankMap.has(rk)) {
        rankMap.set(rk, { rank: rk, total: 0, present: 0, on_duty: 0, absent: 0, leave_off: 0 });
      }
      const m = rankMap.get(rk);
      m.total++;
      if (['PRESENT', 'LATE'].includes(r.status)) m.present++;
      else if (['ON_DUTY', 'ON_POST'].includes(r.status)) m.on_duty++;
      else if (r.status === 'ABSENT') m.absent++;
      else m.leave_off++;
    }

    if (req.query.format === 'csv') {
      const header = 'Date,Service Number,Name,Rank,Status,Assigned Duty,Location,Check-In,Check-Out,Marked By,Verified By';
      const rows = records.map((r) =>
        [
          r.date_key || new Date(r.duty_date).toISOString().slice(0, 10),
          r.personnel_id?.service_number || '',
          `"${(r.personnel_id?.name || '').replace(/"/g, '""')}"`,
          r.personnel_id?.rank_id?.abbreviation || '',
          r.status,
          `"${(r.assigned_duty || '').replace(/"/g, '""')}"`,
          `"${(r.assigned_location || '').replace(/"/g, '""')}"`,
          r.check_in_time || '',
          r.check_out_time || '',
          r.marked_by || '',
          r.verified_by || 'PENDING',
        ].join(',')
      );
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="police360-attendance-${type}-${key}.csv"`);
      return res.send([header, ...rows].join('\n'));
    }

    res.json({
      type,
      startDate: rangeStart.toISOString().slice(0, 10),
      endDate: rangeEnd.toISOString().slice(0, 10),
      rankSummary: [...rankMap.values()],
      records,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
