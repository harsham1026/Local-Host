const express = require('express');
const {
  SalaryProfile,
  PayrollRecord,
  Personnel,
  Attendance,
  LeaveRequest,
  DutyAssignment,
  AuditLog,
} = require('../models');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Configurable demo base amounts by rank (editable by HRMS/SP anytime)
const DEMO_SALARY_DEFAULTS = {
  CPI: { basic_pay: 52000, da: 15600, hra: 8320, travel_allowance: 3000, medical_allowance: 1500, night_duty_allowance: 2000, special_duty_allowance: 1500, pf_nps: 5200, professional_tax: 200, income_tax: 2500 },
  SI:  { basic_pay: 43000, da: 12900, hra: 6880, travel_allowance: 2500, medical_allowance: 1500, night_duty_allowance: 1800, special_duty_allowance: 1200, pf_nps: 4300, professional_tax: 200, income_tax: 1200 },
  ASI: { basic_pay: 36000, da: 10800, hra: 5760, travel_allowance: 2000, medical_allowance: 1200, night_duty_allowance: 1500, special_duty_allowance: 1000, pf_nps: 3600, professional_tax: 200, income_tax: 500 },
  HC:  { basic_pay: 31000, da: 9300,  hra: 4960, travel_allowance: 1800, medical_allowance: 1200, night_duty_allowance: 1400, special_duty_allowance: 900,  pf_nps: 3100, professional_tax: 200, income_tax: 0 },
  PC:  { basic_pay: 26000, da: 7800,  hra: 4160, travel_allowance: 1500, medical_allowance: 1000, night_duty_allowance: 1200, special_duty_allowance: 800,  pf_nps: 2600, professional_tax: 200, income_tax: 0 },
  WPC: { basic_pay: 26000, da: 7800,  hra: 4160, travel_allowance: 1500, medical_allowance: 1000, night_duty_allowance: 1200, special_duty_allowance: 800,  pf_nps: 2600, professional_tax: 200, income_tax: 0 },
};

function getExpectedReviewerRank(officerRank) {
  const r = String(officerRank || '').toUpperCase();
  if (r === 'PC' || r === 'WPC') return 'HC';
  if (r === 'HC') return 'ASI';
  if (r === 'ASI') return 'SI';
  if (r === 'SI') return 'CPI';
  return 'HRMS';
}

function canReviewRank(reviewerRole, expectedRank) {
  const role = String(reviewerRole || '').toUpperCase();
  if (expectedRank === 'HC') return role === 'HC';
  if (expectedRank === 'ASI') return role === 'ASI';
  if (expectedRank === 'SI') return role === 'SI';
  if (expectedRank === 'CPI') return ['CPI', 'CSI'].includes(role);
  if (expectedRank === 'HRMS') return ['HRMS', 'SP'].includes(role);
  return false;
}

function maskBankAccount(acc) {
  if (!acc) return 'Not Provided';
  const s = String(acc);
  if (s.length <= 4) return 'XXXX';
  return 'XXXX-XXXX-' + s.slice(-4);
}

async function ensureSalaryProfilesExist() {
  const [personnelList, existingProfiles] = await Promise.all([
    Personnel.find({ employment_status: 'ACTIVE', account_status: { $ne: 'INACTIVE' } })
      .populate('rank_id', 'abbreviation')
      .lean(),
    SalaryProfile.find().select('personnel_id salary_profile_id').lean(),
  ]);

  const existingSet = new Set(existingProfiles.map((sp) => sp.personnel_id.toString()));
  let nextId = existingProfiles.reduce((m, x) => Math.max(m, x.salary_profile_id || 0), 0) + 1;

  for (const p of personnelList) {
    if (existingSet.has(p._id.toString())) continue;
    const rankAbbr = p.rank_id?.abbreviation || 'PC';
    const d = DEMO_SALARY_DEFAULTS[rankAbbr] || DEMO_SALARY_DEFAULTS.PC;
    const profile = new SalaryProfile({
      salary_profile_id: nextId++,
      personnel_id: p._id,
      service_number: p.service_number,
      bank_name: 'State Bank of India',
      account_number: `30981000${String(p.personnel_id).padStart(4, '0')}`,
      ifsc_code: 'SBIN0000912',
      branch_name: 'Shivamogga Main',
      ...d,
      other_allowances: 0,
      other_deductions: 0,
      effective_date: p.joining_date || new Date('2024-01-01'),
      revision_history: [
        {
          revision_type: 'INITIAL',
          effective_date: p.joining_date || new Date('2024-01-01'),
          previous_gross: 0,
          new_gross: d.basic_pay + d.da + d.hra + d.travel_allowance + d.medical_allowance + d.night_duty_allowance + d.special_duty_allowance,
          previous_net: 0,
          new_net:
            d.basic_pay +
            d.da +
            d.hra +
            d.travel_allowance +
            d.medical_allowance +
            d.night_duty_allowance +
            d.special_duty_allowance -
            (d.pf_nps + d.professional_tax + d.income_tax),
          remarks: 'Initial configurable salary profile',
          updated_by: 'SYSTEM',
          updated_at: new Date(),
        },
      ],
    });
    await profile.save();
  }
}

// 1. Salary & Payroll Dashboard (HRMS / SP / Supervisors)
router.get(
  '/dashboard',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI', 'SI', 'ASI', 'HC'),
  async (req, res) => {
    try {
      await ensureSalaryProfilesExist();

      const now = new Date();
      const month = Number(req.query.month) || now.getMonth() + 1;
      const year = Number(req.query.year) || now.getFullYear();
      const periodKey = `${year}-${String(month).padStart(2, '0')}`;
      const { rank, station } = req.query;
      const isHrmsOrSp = ['HRMS', 'SP'].includes(req.user.role);

      const [profilesRaw, payrollRaw] = await Promise.all([
        SalaryProfile.find()
          .populate({
            path: 'personnel_id',
            select: 'personnel_id service_number name rank_id station_id police_station_name employment_status',
            populate: [
              { path: 'rank_id', select: 'abbreviation rank_name hierarchy_level' },
              { path: 'station_id', select: 'station_name' },
            ],
          })
          .sort({ service_number: 1 })
          .lean(),
        PayrollRecord.find({ period_key: periodKey }).sort({ payroll_id: 1 }).lean(),
      ]);

      let profiles = profilesRaw
        .filter((sp) => sp.personnel_id && sp.personnel_id.employment_status === 'ACTIVE')
        .map((sp) => {
          const p = sp.personnel_id;
          const stName = p.police_station_name || p.station_id?.station_name || 'Vinobhanagara Police Station';
          return {
            _id: sp._id,
            personnel_id: p._id,
            service_number: sp.service_number,
            name: p.name,
            rank: p.rank_id?.abbreviation || '',
            rank_name: p.rank_id?.rank_name || '',
            station_name: stName,
            bank_name: sp.bank_name,
            account_number: isHrmsOrSp ? sp.account_number : maskBankAccount(sp.account_number),
            ifsc_code: isHrmsOrSp ? sp.ifsc_code : 'RESTRICTED',
            branch_name: sp.branch_name,
            basic_pay: sp.basic_pay,
            da: sp.da,
            hra: sp.hra,
            travel_allowance: sp.travel_allowance,
            medical_allowance: sp.medical_allowance,
            night_duty_allowance: sp.night_duty_allowance,
            special_duty_allowance: sp.special_duty_allowance,
            other_allowances: sp.other_allowances,
            total_allowances: sp.total_allowances,
            pf_nps: sp.pf_nps,
            professional_tax: sp.professional_tax,
            income_tax: sp.income_tax,
            other_deductions: sp.other_deductions,
            total_deductions: sp.total_deductions,
            gross_salary: sp.gross_salary,
            net_salary: sp.net_salary,
            effective_date: sp.effective_date,
            revision_history: sp.revision_history || [],
          };
        });

      let payrolls = payrollRaw;
      if (rank) {
        profiles = profiles.filter((p) => p.rank === rank);
        payrolls = payrolls.filter((r) => r.rank === rank);
      }
      if (station) {
        profiles = profiles.filter((p) => p.station_name.toLowerCase().includes(station.toLowerCase()));
        payrolls = payrolls.filter((r) => r.station_name.toLowerCase().includes(station.toLowerCase()));
      }

      const sourceForTotals = payrolls.length > 0 ? payrolls : profiles;
      const summary = {
        totalPersonnel: profiles.length,
        totalMonthlyPayroll: sourceForTotals.reduce((acc, x) => acc + (x.net_salary || 0), 0),
        salaryProcessed: payrolls.filter((r) => ['APPROVED', 'PAID'].includes(r.status)).length,
        salaryPending: payrolls.filter((r) => ['DRAFT', 'UNDER_REVIEW', 'PENDING_APPROVAL'].includes(r.status)).length,
        totalAllowances: sourceForTotals.reduce((acc, x) => acc + (x.total_allowances || 0), 0),
        totalDeductions: sourceForTotals.reduce((acc, x) => acc + (x.total_deductions || 0), 0),
      };

      res.json({ month, year, periodKey, summary, profiles, payrolls });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 2. Update / Revise Individual Salary Profile (HRMS / SP only)
router.put(
  '/profiles/:personnelId',
  authenticateToken,
  authorizeRoles('HRMS', 'SP'),
  async (req, res) => {
    try {
      await ensureSalaryProfilesExist();
      const profile = await SalaryProfile.findOne({ personnel_id: req.params.personnelId });
      if (!profile) {
        return res.status(404).json({ error: 'Salary profile not found.' });
      }

      const prevGross = profile.gross_salary;
      const prevNet = profile.net_salary;

      const numericFields = [
        'basic_pay',
        'da',
        'hra',
        'travel_allowance',
        'medical_allowance',
        'night_duty_allowance',
        'special_duty_allowance',
        'other_allowances',
        'pf_nps',
        'professional_tax',
        'income_tax',
        'other_deductions',
      ];
      for (const f of numericFields) {
        if (req.body[f] !== undefined) {
          const val = Number(req.body[f]);
          if (Number.isNaN(val) || val < 0) {
            return res.status(400).json({ error: `${f} must be a non-negative number.` });
          }
          profile[f] = val;
        }
      }

      if (req.body.bank_name !== undefined) profile.bank_name = String(req.body.bank_name).trim();
      if (req.body.account_number !== undefined) profile.account_number = String(req.body.account_number).trim();
      if (req.body.ifsc_code !== undefined) profile.ifsc_code = String(req.body.ifsc_code).trim().toUpperCase();
      if (req.body.branch_name !== undefined) profile.branch_name = String(req.body.branch_name).trim();

      const effectiveDate = req.body.effective_date ? new Date(req.body.effective_date) : new Date();
      profile.effective_date = effectiveDate;

      await profile.save(); // pre('save') recalculates gross, deductions, net

      profile.revision_history.push({
        revision_type: req.body.revision_type || 'ADJUSTMENT',
        effective_date: effectiveDate,
        previous_gross: prevGross,
        new_gross: profile.gross_salary,
        previous_net: prevNet,
        new_net: profile.net_salary,
        remarks: req.body.remarks || 'Salary structure updated by HRMS',
        updated_by: req.user.service_number,
        updated_at: new Date(),
      });
      await profile.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'SALARY_PROFILE_UPDATED',
        target_collection: 'salary_profiles',
        target_id: String(profile.salary_profile_id),
        reason: `Updated salary structure for ${profile.service_number} (${req.body.revision_type || 'ADJUSTMENT'}).`,
        changes: {
          service_number: profile.service_number,
          previous_net: prevNet,
          new_net: profile.net_salary,
          effective_date: effectiveDate.toISOString().slice(0, 10),
        },
      });

      res.json({ message: 'Salary profile updated and recalculated.', profile });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 3. Generate Monthly Payroll (prevents duplicates for same employee + month)
router.post(
  '/generate',
  authenticateToken,
  authorizeRoles('HRMS', 'SP'),
  async (req, res) => {
    try {
      await ensureSalaryProfilesExist();
      const month = Number(req.body.month);
      const year = Number(req.body.year);
      if (!month || month < 1 || month > 12 || !year) {
        return res.status(400).json({ error: 'Valid month (1-12) and year are required.' });
      }
      const periodKey = `${year}-${String(month).padStart(2, '0')}`;
      const monthStart = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
      const monthEnd = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

      const [profiles, existingPayrolls, attendances, approvedLeaves, dutyAssignments, lastPayroll] = await Promise.all([
        SalaryProfile.find()
          .populate({
            path: 'personnel_id',
            populate: [
              { path: 'rank_id', select: 'abbreviation' },
              { path: 'station_id', select: 'station_name' },
            ],
          })
          .lean(),
        PayrollRecord.find({ period_key: periodKey }).select('personnel_id').lean(),
        Attendance.find({ duty_date: { $gte: monthStart, $lte: monthEnd } }).lean(),
        LeaveRequest.find({
          approval_status: 'APPROVED',
          start_date: { $lte: monthEnd },
          end_date: { $gte: monthStart },
        }).lean(),
        DutyAssignment.find({
          duty_date: { $gte: monthStart, $lte: monthEnd },
          personnel_id: { $ne: null },
          assignment_status: { $in: ['ASSIGNED', 'APPROVED', 'OVERRIDDEN'] },
        })
          .populate('duty_role_id', 'duty_category')
          .lean(),
        PayrollRecord.findOne().sort({ payroll_id: -1 }).lean(),
      ]);

      const existingSet = new Set(existingPayrolls.map((e) => e.personnel_id.toString()));
      let nextPayrollId = lastPayroll ? lastPayroll.payroll_id + 1 : 1;

      const created = [];
      let skipped = 0;

      for (const sp of profiles) {
        const p = sp.personnel_id;
        if (!p || p.employment_status !== 'ACTIVE' || p.account_status === 'INACTIVE') continue;
        const pid = p._id.toString();
        if (existingSet.has(pid)) {
          skipped++;
          continue;
        }

        const pAtt = attendances.filter((a) => a.personnel_id.toString() === pid);
        const presentDays = pAtt.filter((a) => ['PRESENT', 'ON_DUTY', 'ON_POST', 'LATE'].includes(a.status)).length;
        const absentDays = pAtt.filter((a) => a.status === 'ABSENT').length;
        const pLeaves = approvedLeaves.filter((l) => l.personnel_id.toString() === pid).length;
        const pDuties = dutyAssignments.filter((d) => d.personnel_id.toString() === pid);
        const nightShifts = pDuties.filter((d) => d.shift === 'NIGHT').length;
        const specialDuties = pDuties.filter((d) => d.duty_role_id?.duty_category === 'SPECIAL_SQUAD').length;

        const rankAbbr = p.rank_id?.abbreviation || 'PC';
        const stName = p.police_station_name || p.station_id?.station_name || 'Vinobhanagara Police Station';
        const refNo = `KSP-PAY-${year}${String(month).padStart(2, '0')}-${String(nextPayrollId).padStart(4, '0')}`;

        const rec = await PayrollRecord.create({
          payroll_id: nextPayrollId++,
          reference_number: refNo,
          personnel_id: p._id,
          service_number: sp.service_number,
          officer_name: p.name,
          rank: rankAbbr,
          station_name: stName,
          month,
          year,
          period_key: periodKey,
          basic_pay: sp.basic_pay,
          da: sp.da,
          hra: sp.hra,
          travel_allowance: sp.travel_allowance,
          medical_allowance: sp.medical_allowance,
          night_duty_allowance: sp.night_duty_allowance,
          special_duty_allowance: sp.special_duty_allowance,
          other_allowances: sp.other_allowances,
          total_allowances: sp.total_allowances,
          gross_salary: sp.gross_salary,
          pf_nps: sp.pf_nps,
          professional_tax: sp.professional_tax,
          income_tax: sp.income_tax,
          other_deductions: sp.other_deductions,
          total_deductions: sp.total_deductions,
          net_salary: sp.net_salary,
          present_days: presentDays,
          absent_days: absentDays,
          leave_days: pLeaves,
          night_shifts: nightShifts,
          special_duties: specialDuties,
          attendance_remarks:
            absentDays > 0
              ? `${absentDays} absent day(s) flagged for review (no auto-deduction applied).`
              : 'Attendance & leave verified.',
          status: 'DRAFT',
          expected_reviewer_rank: getExpectedReviewerRank(rankAbbr),
          history: [
            {
              action: 'GENERATED',
              actor_id: req.user.service_number,
              actor_role: req.user.role,
              previous_status: '',
              new_status: 'DRAFT',
              remarks: `Generated payroll for ${periodKey}`,
              timestamp: new Date(),
            },
          ],
        });
        created.push(rec);
      }

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'GENERATE_MONTHLY_PAYROLL',
        target_collection: 'payroll_records',
        target_id: periodKey,
        reason: `Generated ${created.length} payroll record(s) for ${periodKey} (skipped ${skipped} existing).`,
        changes: { periodKey, created: created.length, skipped },
      });

      res.status(201).json({
        message: `Generated ${created.length} payroll statement(s) for ${periodKey}${skipped ? ` (${skipped} already existed)` : ''}.`,
        createdCount: created.length,
        skippedCount: skipped,
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 4. Submit Draft Payrolls for Supervisory Review
router.post(
  '/submit-period',
  authenticateToken,
  authorizeRoles('HRMS', 'SP'),
  async (req, res) => {
    try {
      const { periodKey } = req.body;
      const drafts = await PayrollRecord.find({ period_key: periodKey, status: 'DRAFT' });
      for (const rec of drafts) {
        const nextStatus = rec.expected_reviewer_rank === 'HRMS' ? 'PENDING_APPROVAL' : 'UNDER_REVIEW';
        rec.status = nextStatus;
        rec.history.push({
          action: 'SUBMITTED_FOR_REVIEW',
          actor_id: req.user.service_number,
          actor_role: req.user.role,
          previous_status: 'DRAFT',
          new_status: nextStatus,
          remarks: `Routed to ${rec.expected_reviewer_rank}`,
          timestamp: new Date(),
        });
        await rec.save();
      }
      res.json({ message: `Submitted ${drafts.length} payroll record(s) for review.` });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 5. Supervisory Review (PC/WPC -> HC, HC -> ASI, ASI -> SI, SI -> CPI)
router.post(
  '/:id/review',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI', 'SI', 'ASI', 'HC'),
  async (req, res) => {
    try {
      const rec = await PayrollRecord.findById(req.params.id);
      if (!rec) return res.status(404).json({ error: 'Payroll record not found.' });
      if (!['DRAFT', 'UNDER_REVIEW'].includes(rec.status)) {
        return res.status(400).json({ error: `Cannot review payroll in ${rec.status} status.` });
      }
      if (!canReviewRank(req.user.role, rec.expected_reviewer_rank)) {
        return res.status(403).json({
          error: `Hierarchy error: ${rec.rank} payroll must be reviewed by ${rec.expected_reviewer_rank}.`,
        });
      }

      const prev = rec.status;
      rec.status = 'PENDING_APPROVAL';
      rec.reviewed_by = req.user.service_number;
      rec.reviewed_at = new Date();
      rec.history.push({
        action: 'REVIEWED',
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        previous_status: prev,
        new_status: 'PENDING_APPROVAL',
        remarks: req.body.remarks || `Reviewed by ${req.user.service_number}`,
        timestamp: new Date(),
      });
      await rec.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'PAYROLL_REVIEWED',
        target_collection: 'payroll_records',
        target_id: rec.reference_number,
        reason: `Reviewed ${rec.service_number} payroll (${rec.period_key}).`,
        changes: { previous_status: prev, new_status: 'PENDING_APPROVAL' },
      });

      res.json({ message: 'Payroll reviewed and forwarded to HRMS/SP.', payroll: rec });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 6. Final Approval (HRMS / SP authority only)
router.post(
  '/:id/approve',
  authenticateToken,
  authorizeRoles('HRMS', 'SP'),
  async (req, res) => {
    try {
      const rec = await PayrollRecord.findById(req.params.id);
      if (!rec) return res.status(404).json({ error: 'Payroll record not found.' });
      if (['APPROVED', 'PAID'].includes(rec.status)) {
        return res.status(400).json({ error: `Payroll is already ${rec.status}.` });
      }
      const prev = rec.status;
      rec.status = 'APPROVED';
      rec.approved_by = req.user.service_number;
      rec.approved_at = new Date();
      rec.history.push({
        action: 'APPROVED',
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        previous_status: prev,
        new_status: 'APPROVED',
        remarks: req.body.remarks || 'Final approval by HRMS/SP',
        timestamp: new Date(),
      });
      await rec.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'PAYROLL_APPROVED',
        target_collection: 'payroll_records',
        target_id: rec.reference_number,
        reason: `Final approval of ${rec.service_number} payroll (${rec.period_key}).`,
        changes: { previous_status: prev, new_status: 'APPROVED', net_salary: rec.net_salary },
      });

      res.json({ message: 'Payroll approved.', payroll: rec });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 7. Reject Payroll (HRMS / SP or Reviewer)
router.post(
  '/:id/reject',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI', 'SI', 'ASI', 'HC'),
  async (req, res) => {
    try {
      const rec = await PayrollRecord.findById(req.params.id);
      if (!rec) return res.status(404).json({ error: 'Payroll record not found.' });
      if (rec.status === 'PAID') {
        return res.status(400).json({ error: 'Paid payroll cannot be rejected.' });
      }
      const prev = rec.status;
      rec.status = 'REJECTED';
      rec.rejection_reason = req.body.reason || 'Returned for correction';
      rec.history.push({
        action: 'REJECTED',
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        previous_status: prev,
        new_status: 'REJECTED',
        remarks: rec.rejection_reason,
        timestamp: new Date(),
      });
      await rec.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'PAYROLL_REJECTED',
        target_collection: 'payroll_records',
        target_id: rec.reference_number,
        reason: rec.rejection_reason,
        changes: { previous_status: prev, new_status: 'REJECTED' },
      });

      res.json({ message: 'Payroll rejected.', payroll: rec });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 8. Mark Payroll as Paid (HRMS / SP only)
router.post(
  '/:id/pay',
  authenticateToken,
  authorizeRoles('HRMS', 'SP'),
  async (req, res) => {
    try {
      const rec = await PayrollRecord.findById(req.params.id);
      if (!rec) return res.status(404).json({ error: 'Payroll record not found.' });
      if (rec.status !== 'APPROVED') {
        return res.status(400).json({ error: 'Payroll must be APPROVED before marking as PAID.' });
      }
      rec.status = 'PAID';
      rec.paid_by = req.user.service_number;
      rec.paid_at = new Date();
      rec.payment_reference = req.body.payment_reference || `UTR-${Date.now()}`;
      rec.history.push({
        action: 'MARKED_PAID',
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        previous_status: 'APPROVED',
        new_status: 'PAID',
        remarks: `Payment Ref: ${rec.payment_reference}`,
        timestamp: new Date(),
      });
      await rec.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'PAYROLL_MARKED_PAID',
        target_collection: 'payroll_records',
        target_id: rec.reference_number,
        reason: `Marked ${rec.service_number} (${rec.period_key}) as PAID. Ref: ${rec.payment_reference}.`,
        changes: { status: 'PAID', payment_reference: rec.payment_reference, net_salary: rec.net_salary },
      });

      res.json({ message: 'Payroll marked as PAID.', payroll: rec });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 9. My Salary (All 7 roles — own salary only)
router.get('/my-salary', authenticateToken, async (req, res) => {
  try {
    await ensureSalaryProfilesExist();
    const [profile, payrollHistory] = await Promise.all([
      SalaryProfile.findOne({ personnel_id: req.user.id }).lean(),
      PayrollRecord.find({ personnel_id: req.user.id }).sort({ year: -1, month: -1 }).lean(),
    ]);

    const latestPayroll = payrollHistory[0] || null;
    const lastPaid = payrollHistory.find((p) => p.status === 'PAID') || null;

    res.json({
      profile: profile
        ? {
            ...profile,
            account_number: maskBankAccount(profile.account_number),
          }
        : null,
      latestPayroll,
      lastPaymentDate: lastPaid ? lastPaid.paid_at : null,
      payrollHistory,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 10. Official Salary Slip Data (own record or HRMS/SP)
router.get('/slip/:payrollId', authenticateToken, async (req, res) => {
  try {
    const rec = await PayrollRecord.findById(req.params.payrollId).lean();
    if (!rec) return res.status(404).json({ error: 'Payroll slip not found.' });

    const isOwn = rec.personnel_id.toString() === String(req.user.id);
    const isAdmin = ['HRMS', 'SP'].includes(req.user.role);
    if (!isOwn && !isAdmin) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const sp = await SalaryProfile.findOne({ personnel_id: rec.personnel_id }).lean();
    res.json({
      slip: {
        ...rec,
        bank_name: sp?.bank_name || 'State Bank of India',
        masked_account: maskBankAccount(sp?.account_number),
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 11. Payroll Reports & CSV Export
router.get(
  '/reports',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI', 'SI', 'ASI', 'HC'),
  async (req, res) => {
    try {
      const now = new Date();
      const month = Number(req.query.month) || now.getMonth() + 1;
      const year = Number(req.query.year) || now.getFullYear();
      const periodKey = `${year}-${String(month).padStart(2, '0')}`;
      const type = req.query.type || 'monthly';

      const query = type === 'annual' ? { year } : { period_key: periodKey };
      if (type === 'pending') {
        query.status = { $in: ['DRAFT', 'UNDER_REVIEW', 'PENDING_APPROVAL'] };
      }
      if (type === 'individual' && req.query.personnelId) {
        query.personnel_id = req.query.personnelId;
      }

      const records = await PayrollRecord.find(query).sort({ year: -1, month: -1, service_number: 1 }).lean();

      const rankMap = new Map();
      for (const r of records) {
        if (!rankMap.has(r.rank)) {
          rankMap.set(r.rank, { rank: r.rank, count: 0, gross: 0, allowances: 0, deductions: 0, net: 0 });
        }
        const m = rankMap.get(r.rank);
        m.count++;
        m.gross += r.gross_salary || 0;
        m.allowances += r.total_allowances || 0;
        m.deductions += r.total_deductions || 0;
        m.net += r.net_salary || 0;
      }

      if (req.query.format === 'csv') {
        const header = 'Reference,Period,Service Number,Name,Rank,Station,Basic Pay,Allowances,Gross Salary,Deductions,Net Salary,Status,Payment Date';
        const rows = records.map((r) =>
          [
            r.reference_number,
            r.period_key,
            r.service_number,
            `"${r.officer_name.replace(/"/g, '""')}"`,
            r.rank,
            `"${r.station_name.replace(/"/g, '""')}"`,
            r.basic_pay,
            r.total_allowances,
            r.gross_salary,
            r.total_deductions,
            r.net_salary,
            r.status,
            r.paid_at ? new Date(r.paid_at).toISOString().slice(0, 10) : '',
          ].join(',')
        );
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="police360-payroll-${type}-${periodKey}.csv"`);
        return res.send([header, ...rows].join('\n'));
      }

      res.json({
        type,
        periodKey,
        year,
        rankSummary: [...rankMap.values()],
        records,
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

module.exports = router;
