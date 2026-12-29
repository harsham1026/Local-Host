const express = require('express');
const {
  TransferOrder,
  PostingHistory,
  Personnel,
  PoliceStation,
  Rank,
  StationRankStrength,
  Document,
  AuditLog,
} = require('../models');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { recalculateStationStrengths } = require('../services/strengthService');
const { STATIONS } = require('../data/stations');

const router = express.Router();

const ACTIVE_TRANSFER_STATUSES = [
  'DRAFT',
  'SUBMITTED',
  'UNDER_REVIEW',
  'APPROVED',
  'RELIEVED',
  'AWAITING_JOINING',
  'JOINED',
];

async function findOrCreatePoliceStation(stationName, meta = {}) {
  let st = await PoliceStation.findOne({ station_name: stationName });
  if (st) return st;

  const lastSt = await PoliceStation.findOne().sort({ station_id: -1 }).lean();
  const nextId = lastSt ? lastSt.station_id + 1 : 2;
  const stationMeta = STATIONS.find((s) => s.name === stationName);

  st = await PoliceStation.create({
    station_id: nextId,
    station_name: stationName,
    station_code: stationMeta?.stationCode || `STN-${nextId}`,
    subdivision: meta.subdivision || stationMeta?.subdivision || 'Shivamogga Sub-Division',
    circle: meta.circle || stationMeta?.circleName || 'District Circle',
  });

  // Initialize StationRankStrength rows for the new station
  const ranks = await Rank.find().lean();
  const lastStr = await StationRankStrength.findOne().sort({ strength_id: -1 }).lean();
  let nextStrId = lastStr ? lastStr.strength_id + 1 : 1;
  for (const r of ranks) {
    await StationRankStrength.create({
      strength_id: nextStrId++,
      station_id: st._id,
      rank_id: r._id,
      sanctioned_strength: 10,
      actual_strength: 0,
      available_strength: 0,
      recorded_on: new Date(),
    });
  }

  return st;
}

// 1. Transfer & Posting Dashboard
router.get(
  '/dashboard',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI', 'SI'),
  async (req, res) => {
    try {
      const { district, subdivision, circle, station, rank, status } = req.query;

      const [totalPersonnel, allTransfers, postingHistories] = await Promise.all([
        Personnel.countDocuments({ employment_status: 'ACTIVE', account_status: { $ne: 'INACTIVE' } }),
        TransferOrder.find().sort({ transfer_id: -1 }).lean(),
        PostingHistory.find().sort({ posting_id: -1 }).limit(100).lean(),
      ]);

      const summary = {
        totalPersonnel,
        pendingTransferRequests: allTransfers.filter((t) => ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW'].includes(t.status)).length,
        approvedTransfers: allTransfers.filter((t) => t.status === 'APPROVED').length,
        recentlyTransferred: allTransfers.filter((t) => t.status === 'COMPLETED').length,
        pendingJoiningReports: allTransfers.filter((t) => ['RELIEVED', 'AWAITING_JOINING', 'JOINED'].includes(t.status)).length,
      };

      let transfers = allTransfers;
      if (district) {
        transfers = transfers.filter(
          (t) =>
            (t.current_district || '').toLowerCase().includes(district.toLowerCase()) ||
            (t.new_district || '').toLowerCase().includes(district.toLowerCase())
        );
      }
      if (subdivision) {
        transfers = transfers.filter(
          (t) =>
            (t.current_subdivision || '').toLowerCase().includes(subdivision.toLowerCase()) ||
            (t.new_subdivision || '').toLowerCase().includes(subdivision.toLowerCase())
        );
      }
      if (circle) {
        transfers = transfers.filter(
          (t) =>
            (t.current_circle || '').toLowerCase().includes(circle.toLowerCase()) ||
            (t.new_circle || '').toLowerCase().includes(circle.toLowerCase())
        );
      }
      if (station) {
        transfers = transfers.filter(
          (t) =>
            t.current_station.toLowerCase().includes(station.toLowerCase()) ||
            t.new_station.toLowerCase().includes(station.toLowerCase())
        );
      }
      if (rank) transfers = transfers.filter((t) => t.rank === rank);
      if (status) transfers = transfers.filter((t) => t.status === status);

      res.json({
        summary,
        stations: STATIONS,
        transfers,
        postingHistories,
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 2. Create Transfer Order (HRMS / SP)
router.post(
  '/',
  authenticateToken,
  authorizeRoles('HRMS', 'SP'),
  async (req, res) => {
    try {
      const {
        personnelId,
        new_district,
        new_subdivision,
        new_circle,
        new_station,
        new_special_unit,
        new_reporting_officer,
        new_reporting_officer_svc,
        transfer_type,
        transfer_order_number,
        order_date,
        effective_date,
        relieving_date,
        reporting_date,
        remarks,
        transfer_order_doc,
        submitImmediately,
      } = req.body;

      if (!personnelId || !new_station || !effective_date) {
        return res.status(400).json({ error: 'Personnel, New Police Station, and Effective Date are required.' });
      }

      const officer = await Personnel.findById(personnelId)
        .populate('rank_id', 'abbreviation')
        .populate('station_id', 'station_name subdivision circle');
      if (!officer) {
        return res.status(404).json({ error: 'Personnel record not found.' });
      }

      // Prevent duplicate / conflicting active transfer orders
      const activeConflict = await TransferOrder.findOne({
        personnel_id: officer._id,
        status: { $in: ACTIVE_TRANSFER_STATUSES },
      });
      if (activeConflict) {
        return res.status(409).json({
          error: `${officer.service_number} already has an active transfer order (${activeConflict.transfer_order_number} · ${activeConflict.status}).`,
        });
      }

      const currentStation = officer.police_station_name || officer.station_id?.station_name || 'Vinobhanagara Police Station';
      if (currentStation.trim().toLowerCase() === String(new_station).trim().toLowerCase() && !new_special_unit) {
        return res.status(400).json({ error: 'New Police Station must be different from Current Police Station.' });
      }

      const lastTrf = await TransferOrder.findOne().sort({ transfer_id: -1 }).lean();
      const nextId = lastTrf ? lastTrf.transfer_id + 1 : 1;
      const orderNo =
        (transfer_order_number && String(transfer_order_number).trim().toUpperCase()) ||
        `KSP-TRF-${new Date().getFullYear()}-${String(nextId).padStart(4, '0')}`;

      const dupOrderNo = await TransferOrder.findOne({ transfer_order_number: orderNo });
      if (dupOrderNo) {
        return res.status(409).json({ error: `Transfer Order Number "${orderNo}" already exists.` });
      }

      const stationMeta = STATIONS.find((s) => s.name === new_station);
      const initialStatus = submitImmediately ? 'SUBMITTED' : 'DRAFT';

      const created = await TransferOrder.create({
        transfer_id: nextId,
        transfer_order_number: orderNo,
        personnel_id: officer._id,
        service_number: officer.service_number,
        officer_name: officer.name,
        rank: officer.rank_id?.abbreviation || 'PC',
        current_district: officer.district || 'Shivamogga',
        current_subdivision: officer.station_id?.subdivision || 'Shivamogga Sub-Division',
        current_circle: officer.station_id?.circle || 'Doddapete Circle',
        current_station: currentStation,
        current_station_id: officer.station_id?._id || officer.station_id,
        new_district: (new_district && new_district.trim()) || 'Shivamogga',
        new_subdivision: new_subdivision || stationMeta?.subdivision || 'Shivamogga Sub-Division',
        new_circle: new_circle || stationMeta?.circleName || '',
        new_station: String(new_station).trim(),
        new_special_unit: (new_special_unit && new_special_unit.trim()) || '',
        new_reporting_officer: (new_reporting_officer && new_reporting_officer.trim()) || '',
        new_reporting_officer_svc: (new_reporting_officer_svc && new_reporting_officer_svc.trim().toUpperCase()) || '',
        transfer_type: transfer_type || 'Administrative Transfer',
        order_date: order_date ? new Date(order_date) : new Date(),
        effective_date: new Date(effective_date),
        relieving_date: relieving_date ? new Date(relieving_date) : null,
        reporting_date: reporting_date ? new Date(reporting_date) : null,
        status: initialStatus,
        remarks: remarks || '',
        transfer_order_doc: transfer_order_doc || '',
        created_by: req.user.service_number,
        approval_history: [
          {
            action: submitImmediately ? 'CREATED_AND_SUBMITTED' : 'CREATED_DRAFT',
            actor_id: req.user.service_number,
            actor_role: req.user.role,
            previous_status: '',
            new_status: initialStatus,
            remarks: remarks || `Created transfer order ${orderNo}`,
            timestamp: new Date(),
          },
        ],
      });

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'CREATE_TRANSFER_ORDER',
        target_collection: 'transfer_orders',
        target_id: orderNo,
        reason: `Initiated ${created.transfer_type} for ${officer.service_number}: ${currentStation} -> ${created.new_station}.`,
        changes: { transfer_order_number: orderNo, status: initialStatus },
      });

      res.status(201).json({ message: `Transfer order ${orderNo} created.`, transfer: created });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 3. Submit Draft Transfer Order
router.post('/:id/submit', authenticateToken, authorizeRoles('HRMS', 'SP', 'CPI', 'CSI'), async (req, res) => {
  try {
    const trf = await TransferOrder.findById(req.params.id);
    if (!trf) return res.status(404).json({ error: 'Transfer order not found.' });
    if (trf.status !== 'DRAFT') return res.status(400).json({ error: `Cannot submit from ${trf.status} status.` });

    trf.status = 'SUBMITTED';
    trf.approval_history.push({
      action: 'SUBMITTED',
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      previous_status: 'DRAFT',
      new_status: 'SUBMITTED',
      remarks: req.body.remarks || 'Submitted for review & approval',
      timestamp: new Date(),
    });
    await trf.save();
    res.json({ message: 'Transfer order submitted.', transfer: trf });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Review Transfer Order
router.post('/:id/review', authenticateToken, authorizeRoles('HRMS', 'SP', 'CPI', 'CSI'), async (req, res) => {
  try {
    const trf = await TransferOrder.findById(req.params.id);
    if (!trf) return res.status(404).json({ error: 'Transfer order not found.' });
    if (trf.status !== 'SUBMITTED') return res.status(400).json({ error: `Cannot review from ${trf.status} status.` });

    trf.status = 'UNDER_REVIEW';
    trf.approval_history.push({
      action: 'UNDER_REVIEW',
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      previous_status: 'SUBMITTED',
      new_status: 'UNDER_REVIEW',
      remarks: req.body.remarks || 'Under supervisory review',
      timestamp: new Date(),
    });
    await trf.save();
    res.json({ message: 'Transfer order marked Under Review.', transfer: trf });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Approve Transfer Order
router.post('/:id/approve', authenticateToken, authorizeRoles('HRMS', 'SP', 'CPI'), async (req, res) => {
  try {
    const trf = await TransferOrder.findById(req.params.id);
    if (!trf) return res.status(404).json({ error: 'Transfer order not found.' });
    if (!['SUBMITTED', 'UNDER_REVIEW', 'DRAFT'].includes(trf.status)) {
      return res.status(400).json({ error: `Cannot approve from ${trf.status} status.` });
    }
    const prev = trf.status;
    trf.status = 'APPROVED';
    trf.approved_by = req.user.service_number;
    trf.approved_at = new Date();
    trf.approval_history.push({
      action: 'APPROVED',
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      previous_status: prev,
      new_status: 'APPROVED',
      remarks: req.body.remarks || 'Transfer order approved',
      timestamp: new Date(),
    });
    await trf.save();

    await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'APPROVE_TRANSFER_ORDER',
      target_collection: 'transfer_orders',
      target_id: trf.transfer_order_number,
      reason: `Approved transfer order ${trf.transfer_order_number} for ${trf.service_number}.`,
      changes: { previous_status: prev, new_status: 'APPROVED' },
    });

    res.json({ message: 'Transfer order approved.', transfer: trf });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Reject Transfer Order
router.post('/:id/reject', authenticateToken, authorizeRoles('HRMS', 'SP', 'CPI'), async (req, res) => {
  try {
    const trf = await TransferOrder.findById(req.params.id);
    if (!trf) return res.status(404).json({ error: 'Transfer order not found.' });
    if (['COMPLETED', 'REJECTED'].includes(trf.status)) {
      return res.status(400).json({ error: `Cannot reject transfer in ${trf.status} status.` });
    }
    const prev = trf.status;
    trf.status = 'REJECTED';
    trf.approval_history.push({
      action: 'REJECTED',
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      previous_status: prev,
      new_status: 'REJECTED',
      remarks: req.body.remarks || 'Transfer order rejected',
      timestamp: new Date(),
    });
    await trf.save();

    await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'REJECT_TRANSFER_ORDER',
      target_collection: 'transfer_orders',
      target_id: trf.transfer_order_number,
      reason: req.body.remarks || 'Rejected transfer order',
      changes: { previous_status: prev, new_status: 'REJECTED' },
    });

    res.json({ message: 'Transfer order rejected.', transfer: trf });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Relieve Officer from Current Station -> AWAITING_JOINING
router.post('/:id/relieve', authenticateToken, authorizeRoles('HRMS', 'SP', 'CPI', 'CSI', 'SI'), async (req, res) => {
  try {
    const trf = await TransferOrder.findById(req.params.id);
    if (!trf) return res.status(404).json({ error: 'Transfer order not found.' });
    if (trf.status !== 'APPROVED') {
      return res.status(400).json({ error: 'Transfer order must be APPROVED before relieving the officer.' });
    }

    const relDate = req.body.relieving_date ? new Date(req.body.relieving_date) : new Date();
    trf.relieving_date = relDate;
    trf.relieved_by = req.user.service_number;
    if (req.body.relieving_report_doc) trf.relieving_report_doc = req.body.relieving_report_doc;
    trf.status = 'AWAITING_JOINING';
    trf.approval_history.push(
      {
        action: 'RELIEVED',
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        previous_status: 'APPROVED',
        new_status: 'RELIEVED',
        remarks: req.body.remarks || `Relieved from ${trf.current_station}`,
        timestamp: new Date(),
      },
      {
        action: 'AWAITING_JOINING',
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        previous_status: 'RELIEVED',
        new_status: 'AWAITING_JOINING',
        remarks: `Awaiting joining report at ${trf.new_station}`,
        timestamp: new Date(),
      }
    );
    await trf.save();

    await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'OFFICER_RELIEVED',
      target_collection: 'transfer_orders',
      target_id: trf.transfer_order_number,
      reason: `Relieved ${trf.service_number} from ${trf.current_station}; awaiting joining at ${trf.new_station}.`,
      changes: { relieving_date: relDate.toISOString().slice(0, 10), status: 'AWAITING_JOINING' },
    });

    res.json({ message: `${trf.service_number} relieved; awaiting joining report.`, transfer: trf });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Submit Joining Report (Officer themselves or Authorized Supervisor)
router.post('/:id/joining-report', authenticateToken, async (req, res) => {
  try {
    const trf = await TransferOrder.findById(req.params.id);
    if (!trf) return res.status(404).json({ error: 'Transfer order not found.' });

    const isOwn = trf.personnel_id.toString() === String(req.user.id);
    const isSupervisor = ['HRMS', 'SP', 'CPI', 'CSI', 'SI'].includes(req.user.role);
    if (!isOwn && !isSupervisor) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    if (!['RELIEVED', 'AWAITING_JOINING'].includes(trf.status)) {
      return res.status(400).json({ error: 'Officer must be relieved before submitting a joining report.' });
    }

    const repDate = req.body.reporting_date ? new Date(req.body.reporting_date) : new Date();
    trf.reporting_date = repDate;
    trf.joined_at = repDate;
    if (req.body.joining_report_doc) trf.joining_report_doc = req.body.joining_report_doc;
    trf.status = 'JOINED';
    trf.approval_history.push({
      action: 'JOINING_REPORT_SUBMITTED',
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      previous_status: 'AWAITING_JOINING',
      new_status: 'JOINED',
      remarks: req.body.remarks || `Reported for duty at ${trf.new_station}`,
      timestamp: new Date(),
    });
    await trf.save();

    await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'JOINING_REPORT_SUBMITTED',
      target_collection: 'transfer_orders',
      target_id: trf.transfer_order_number,
      reason: `${trf.service_number} submitted joining report at ${trf.new_station}.`,
      changes: { reporting_date: repDate.toISOString().slice(0, 10), status: 'JOINED' },
    });

    res.json({ message: 'Joining report submitted for HRMS confirmation.', transfer: trf });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9. Confirm Joining & Complete Transfer (updates Personnel, PostingHistory, Stations & Strengths)
router.post('/:id/confirm-joining', authenticateToken, authorizeRoles('HRMS', 'SP'), async (req, res) => {
  try {
    const trf = await TransferOrder.findById(req.params.id);
    if (!trf) return res.status(404).json({ error: 'Transfer order not found.' });
    if (trf.status !== 'JOINED') {
      return res.status(400).json({ error: 'Joining report must be submitted (JOINED) before confirmation.' });
    }

    const officer = await Personnel.findById(trf.personnel_id).populate('rank_id', 'abbreviation rank_name');
    if (!officer) return res.status(404).json({ error: 'Personnel record not found.' });

    const oldStationId = officer.station_id;
    const newStationDoc = await findOrCreatePoliceStation(trf.new_station, {
      subdivision: trf.new_subdivision,
      circle: trf.new_circle,
    });

    // Append permanent PostingHistory record (never overwrite historical records)
    const lastHist = await PostingHistory.findOne().sort({ posting_id: -1 }).lean();
    const nextHistId = lastHist ? lastHist.posting_id + 1 : 1;
    await PostingHistory.create({
      posting_id: nextHistId,
      personnel_id: officer._id,
      service_number: officer.service_number,
      officer_name: officer.name,
      rank: officer.rank_id?.abbreviation || trf.rank,
      previous_station: trf.current_station,
      previous_district: trf.current_district,
      previous_designation: officer.rank_id?.rank_name || trf.rank,
      new_station: trf.new_station,
      new_district: trf.new_district,
      new_subdivision: trf.new_subdivision,
      new_circle: trf.new_circle,
      new_special_unit: trf.new_special_unit,
      joining_date: trf.reporting_date || new Date(),
      relieving_date: trf.relieving_date || new Date(),
      transfer_order_reference: trf.transfer_order_number,
      reporting_officer: trf.new_reporting_officer || '',
      created_by: req.user.service_number,
    });

    // Update Personnel current posting & reporting officer (preserving attendance, leave, salary, duty history)
    officer.station_id = newStationDoc._id;
    officer.police_station_name = trf.new_station;
    officer.assigned_police_station = trf.new_station;
    officer.district = trf.new_district;
    if (trf.new_reporting_officer) officer.reporting_officer_name = trf.new_reporting_officer;
    if (trf.new_reporting_officer_svc) officer.reporting_officer_service_number = trf.new_reporting_officer_svc;
    officer.service_register = officer.service_register || {
      posting_history: [],
      promotions: [],
      transfers: [],
      training_records: [],
    };
    officer.service_register.posting_history.push(
      `${trf.new_station} (${(trf.reporting_date || new Date()).toISOString().slice(0, 10)} - Present)`
    );
    officer.service_register.transfers.push(
      `Transferred ${trf.current_station} -> ${trf.new_station} (Order: ${trf.transfer_order_number})`
    );
    await officer.save();

    // Recalculate manpower strengths for BOTH old and new stations
    await recalculateStationStrengths(oldStationId, new Date());
    if (oldStationId.toString() !== newStationDoc._id.toString()) {
      await recalculateStationStrengths(newStationDoc._id, new Date());
    }

    trf.status = 'COMPLETED';
    trf.joining_confirmed_by = req.user.service_number;
    trf.approval_history.push({
      action: 'COMPLETED',
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      previous_status: 'JOINED',
      new_status: 'COMPLETED',
      remarks: `Joining confirmed; ${trf.service_number} active at ${trf.new_station}.`,
      timestamp: new Date(),
    });
    await trf.save();

    const lastDoc = await Document.findOne().sort({ doc_id: -1 }).lean();
    await Document.create({
      doc_id: lastDoc ? lastDoc.doc_id + 1 : 1,
      station_id: newStationDoc._id,
      doc_type: 'TRANSFER_ORDER',
      title: `Transfer & Joining Order ${trf.transfer_order_number} (${trf.service_number})`,
      status: 'APPROVED',
      uploaded_by: req.user.service_number,
      file_url: `/api/transfers/${trf._id}/document`,
    });

    await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'TRANSFER_COMPLETED',
      target_collection: 'transfer_orders',
      target_id: trf.transfer_order_number,
      reason: `Completed transfer of ${trf.service_number} (${trf.current_station} -> ${trf.new_station}). Station manpower recalculated.`,
      changes: {
        service_number: trf.service_number,
        previous_station: trf.current_station,
        new_station: trf.new_station,
        status: 'COMPLETED',
      },
    });

    res.json({
      message: `Transfer ${trf.transfer_order_number} completed. ${trf.service_number} is now posted at ${trf.new_station}.`,
      transfer: trf,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 10. My Postings & Transfers (All 7 roles)
router.get('/my', authenticateToken, async (req, res) => {
  try {
    const [officer, transfers, postingHistory] = await Promise.all([
      Personnel.findById(req.user.id)
        .populate('rank_id', 'abbreviation rank_name')
        .populate('station_id', 'station_name subdivision circle')
        .lean(),
      TransferOrder.find({ personnel_id: req.user.id }).sort({ transfer_id: -1 }).lean(),
      PostingHistory.find({ personnel_id: req.user.id }).sort({ posting_id: -1 }).lean(),
    ]);

    res.json({
      currentPosting: officer
        ? {
            service_number: officer.service_number,
            name: officer.name,
            rank: officer.rank_id?.abbreviation || '',
            station: officer.police_station_name || officer.station_id?.station_name || '',
            district: officer.district || 'Shivamogga',
            reporting_officer: officer.reporting_officer_name || 'Information Not Provided',
            joining_date: officer.joining_date,
          }
        : null,
      transfers,
      postingHistory,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 11. Printable / Downloadable Transfer Order Document
router.get('/:id/document', authenticateToken, async (req, res) => {
  try {
    const trf = await TransferOrder.findById(req.params.id).lean();
    if (!trf) return res.status(404).json({ error: 'Transfer order not found.' });
    const isOwn = trf.personnel_id.toString() === String(req.user.id);
    const isAdmin = ['HRMS', 'SP', 'CPI', 'CSI', 'SI'].includes(req.user.role);
    if (!isOwn && !isAdmin) return res.status(403).json({ error: 'Access denied.' });
    res.json({ transfer: trf });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
