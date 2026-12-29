require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const {
  PoliceStation,
  Rank,
  StationRankStrength,
  Personnel,
  DutyRole,
  Roster,
  DutyAssignment,
  Availability,
  LeaveRequest,
  Document,
  AuditLog,
  Attendance,
  DutyReport,
  GeoBeat,
  GeoAssignment,
} = require('./models');
const { recalculateStationStrengths } = require('./services/strengthService');
const { generateSmartRoster } = require('./services/rosterEngine');

const RANK_DEFINITIONS = [
  { rank_id: 1, abbreviation: 'CPI', rank_name: 'Circle Police Inspector', hierarchy_level: 1, sanctioned: 1 },
  { rank_id: 2, abbreviation: 'SI',  rank_name: 'Sub-Inspector',           hierarchy_level: 2, sanctioned: 3 },
  { rank_id: 3, abbreviation: 'ASI', rank_name: 'Assistant Sub-Inspector', hierarchy_level: 3, sanctioned: 4 },
  { rank_id: 4, abbreviation: 'HC',  rank_name: 'Head Constable',          hierarchy_level: 4, sanctioned: 8 },
  { rank_id: 5, abbreviation: 'PC',  rank_name: 'Police Constable',        hierarchy_level: 5, sanctioned: 12 },
  { rank_id: 6, abbreviation: 'WPC', rank_name: 'Woman Police Constable',  hierarchy_level: 5, sanctioned: 12 },
];

const DUTY_ROLES_SEED = [
  { duty_role_id: 1,  duty_name: 'Day SHO',        duty_category: 'STATION_COMMAND', required_rank: 'SI',  required_personnel: 1, default_shift: 'DAY',   location: 'Station House Desk',       requires_female: false },
  { duty_role_id: 2,  duty_name: 'Day Sentry',     duty_category: 'SENTRY',          required_rank: 'HC',  required_personnel: 1, default_shift: 'DAY',   location: 'Main Gate & Lockup',       requires_female: false },
  { duty_role_id: 3,  duty_name: 'SW / ASW',       duty_category: 'INVESTIGATION',   required_rank: 'ASI', required_personnel: 1, default_shift: 'DAY',   location: 'Station Writer Desk',      requires_female: false },
  { duty_role_id: 4,  duty_name: 'Court Duty',     duty_category: 'COURT_ESCORT',    required_rank: 'PC',  required_personnel: 1, default_shift: 'DAY',   location: 'District Court Complex',   requires_female: false },
  { duty_role_id: 5,  duty_name: 'Akka Pade',      duty_category: 'SPECIAL_SQUAD',   required_rank: 'WPC', required_personnel: 1, default_shift: 'DAY',   location: 'Women Safety Patrol Zone', requires_female: true },
  { duty_role_id: 6,  duty_name: 'Computer',       duty_category: 'INVESTIGATION',   required_rank: 'PC',  required_personnel: 1, default_shift: 'DAY',   location: 'CCTNS / Computer Room',    requires_female: false },
  { duty_role_id: 7,  duty_name: 'Process',        duty_category: 'COURT_ESCORT',    required_rank: 'PC',  required_personnel: 1, default_shift: 'DAY',   location: 'Summons & Warrant Desk',   requires_female: false },
  { duty_role_id: 8,  duty_name: 'Petition',       duty_category: 'INVESTIGATION',   required_rank: 'HC',  required_personnel: 1, default_shift: 'DAY',   location: 'Public Grievance Desk',    requires_female: false },
  { duty_role_id: 9,  duty_name: 'Crime Duty',     duty_category: 'INVESTIGATION',   required_rank: 'ASI', required_personnel: 1, default_shift: 'DAY',   location: 'Crime Investigation Unit', requires_female: false },
  { duty_role_id: 10, duty_name: 'Night SHO',      duty_category: 'STATION_COMMAND', required_rank: 'SI',  required_personnel: 1, default_shift: 'NIGHT', location: 'Station House Desk',       requires_female: false },
  { duty_role_id: 11, duty_name: 'Night Sentry',   duty_category: 'SENTRY',          required_rank: 'HC',  required_personnel: 1, default_shift: 'NIGHT', location: 'Main Gate & Lockup',       requires_female: false },
  { duty_role_id: 12, duty_name: 'ERSS Duty',      duty_category: 'BEAT_PATROL',     required_rank: 'PC',  required_personnel: 1, default_shift: 'NIGHT', location: '112 ERSS Patrol Vehicle',  requires_female: false },
  { duty_role_id: 13, duty_name: 'Night Beat 1&2', duty_category: 'BEAT_PATROL',     required_rank: 'PC',  required_personnel: 1, default_shift: 'NIGHT', location: 'Vinobhanagara Beat 1 & 2', requires_female: false },
  { duty_role_id: 14, duty_name: 'Night Beat 3&4', duty_category: 'BEAT_PATROL',     required_rank: 'PC',  required_personnel: 1, default_shift: 'NIGHT', location: 'Vinobhanagara Beat 3 & 4', requires_female: false },
  { duty_role_id: 15, duty_name: 'G/M Beat',       duty_category: 'BEAT_PATROL',     required_rank: 'PC',  required_personnel: 1, default_shift: 'NIGHT', location: 'Gopala / Malligenahalli',  requires_female: false },
  { duty_role_id: 16, duty_name: 'Special Duty',   duty_category: 'SPECIAL_SQUAD',   required_rank: 'PC',  required_personnel: 1, default_shift: 'NIGHT', location: 'VIP / Bandobast Sector',   requires_female: false },
];

async function seedDatabase(force = true) {
  if (!force) {
    const existingCount = await Personnel.countDocuments();
    if (existingCount > 0) {
      return { skipped: true, count: existingCount };
    }
  }

  await Promise.all([
    PoliceStation.deleteMany({}),
    Rank.deleteMany({}),
    StationRankStrength.deleteMany({}),
    Personnel.deleteMany({}),
    DutyRole.deleteMany({}),
    Roster.deleteMany({}),
    DutyAssignment.deleteMany({}),
    Availability.deleteMany({}),
    LeaveRequest.deleteMany({}),
    Document.deleteMany({}),
    AuditLog.deleteMany({}),
    Attendance.deleteMany({}),
    DutyReport.deleteMany({}),
    GeoBeat.deleteMany({}),
    GeoAssignment.deleteMany({}),
  ]);

  const station = await PoliceStation.create({
    station_id: 1,
    station_name: 'Vinobhanagara Police Station',
    station_code: 'SMG-VBN-PS',
    subdivision: 'Shivamogga Sub-Division',
    circle: 'Shivamogga Rural & Urban Circle',
  });

  const rankDocs = await Rank.insertMany(
    RANK_DEFINITIONS.map((r) => ({
      rank_id: r.rank_id,
      rank_name: r.rank_name,
      abbreviation: r.abbreviation,
      hierarchy_level: r.hierarchy_level,
    }))
  );

  const rankByAbbr = new Map(rankDocs.map((r) => [r.abbreviation, r]));
  const defaultPasswordHash = await bcrypt.hash('police360', 10);

  let nextPersonnelId = 1;
  const personnelPayloads = [];

  for (const def of RANK_DEFINITIONS) {
    const rankDoc = rankByAbbr.get(def.abbreviation);
    const gender = def.abbreviation === 'WPC' ? 'Female' : 'Male';
    const roleAccess =
      def.abbreviation === 'CPI'
        ? ['CPI', 'CSI', 'HRMS']
        : [def.abbreviation];

    for (let i = 1; i <= def.sanctioned; i++) {
      const isWomanHC = def.abbreviation === 'HC' && i >= def.sanctioned - 1;
      const itemGender = isWomanHC ? 'Female' : gender;
      const displayName = isWomanHC ? `WHC ${i} (Woman HC)` : `${def.abbreviation} ${i}`;
      personnelPayloads.push({
        personnel_id: nextPersonnelId++,
        service_number: `${def.abbreviation}-${i}`,
        name: displayName,
        rank_id: rankDoc._id,
        station_id: station._id,
        gender: itemGender,
        employment_status: 'ACTIVE',
        total_duties: (i % 5) + 8,
        night_duties: i % 4,
        password_hash: defaultPasswordHash,
        role_access: roleAccess,
        joining_date: new Date(2016 + (i % 7), (i % 12), 10),
        service_register: {
          posting_history: [
            `Shivamogga Rural PS (${2017 + (i % 3)} - ${2020 + (i % 2)})`,
            `Vinobhanagara Police Station (${2021 + (i % 3)} - Present)`,
          ],
          promotions: def.hierarchy_level <= 4 ? [`Promoted to ${def.abbreviation} (${2022 + (i % 3)})`] : [],
          transfers: [`Transferred to Vinobhanagara PS on administrative order #${100 + i}`],
          training_records: [
            'District Induction & Law Enforcement Drill',
            def.abbreviation === 'WPC' ? 'Akka Pade Women Safety Module' : 'CCTNS & Smart Beat Operations',
          ],
        },
      });
    }
  }

  const insertedPersonnel = await Personnel.insertMany(personnelPayloads);
  const personnelByService = new Map(
    insertedPersonnel.map((p) => [p.service_number, p])
  );

  // Create initial station_rank_strengths
  let strengthId = 1;
  await StationRankStrength.insertMany(
    RANK_DEFINITIONS.map((def) => ({
      strength_id: strengthId++,
      station_id: station._id,
      rank_id: rankByAbbr.get(def.abbreviation)._id,
      sanctioned_strength: def.sanctioned,
      actual_strength: def.sanctioned,
      available_strength: def.sanctioned,
      recorded_on: new Date(),
    }))
  );

  // Seed 10 duty roles
  await DutyRole.insertMany(DUTY_ROLES_SEED);

  // Pre-mark 4 sample unavailable statuses covering today
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);
  const tomorrowEnd = new Date(todayEnd);
  tomorrowEnd.setDate(tomorrowEnd.getDate() + 1);

  const sampleUnavailable = [
    { service_no: 'HC-4',  type: 'CL',       remarks: 'Casual Leave (Approved)' },
    { service_no: 'PC-5',  type: 'W_OFF',    remarks: 'Weekly Off' },
    { service_no: 'PC-12', type: 'OOD',      remarks: 'Out on Duty - District Escort' },
    { service_no: 'ASI-2', type: 'TRAINING', remarks: 'District Refresher Training' },
  ];

  let avId = 1;
  await Availability.insertMany(
    sampleUnavailable.map((item) => ({
      availability_id: avId++,
      personnel_id: personnelByService.get(item.service_no)._id,
      start_date: todayStart,
      end_date: tomorrowEnd,
      availability_type: item.type,
      remarks: item.remarks,
    }))
  );

  // Seed sample leave requests (1 approved matching HC-4 -> ASI-1, 1 pending for PC-8 -> HC-1)
  await LeaveRequest.insertMany([
    {
      leave_id: 1,
      personnel_id: personnelByService.get('HC-4')._id,
      applicant_service_number: 'HC-4',
      applicant_rank: 'HC',
      leave_type: 'CL',
      start_date: todayStart,
      end_date: tomorrowEnd,
      num_days: 2,
      reason: 'Personal family requirement',
      approval_status: 'APPROVED',
      assigned_approver: personnelByService.get('ASI-1')._id,
      assigned_approver_service_number: 'ASI-1',
      assigned_approver_rank: 'ASI',
      approved_by: personnelByService.get('ASI-1')._id,
      approver_designation: 'ASI',
      decision_timestamp: new Date(),
    },
    {
      leave_id: 2,
      personnel_id: personnelByService.get('PC-8')._id,
      applicant_service_number: 'PC-8',
      applicant_rank: 'PC',
      leave_type: 'W_OFF',
      start_date: tomorrowEnd,
      end_date: tomorrowEnd,
      num_days: 1,
      reason: 'Scheduled weekly off request',
      approval_status: 'PENDING',
      assigned_approver: personnelByService.get('HC-1')._id,
      assigned_approver_service_number: 'HC-1',
      assigned_approver_rank: 'HC',
      approved_by: null,
    },
  ]);

  await recalculateStationStrengths(station._id, new Date());

  // Seed initial Documents & Orders
  await Document.insertMany([
    {
      doc_id: 1,
      file_number: 'SMG-ORD-2026-014',
      station_id: station._id,
      doc_type: 'ORDER',
      title: 'Standing Order No. 14/2026 — Night Beat & ERSS Deployment Protocol',
      status: 'APPROVED',
      uploaded_by: 'CPI-1',
      file_url: '/docs/standing-order-14-2026.pdf',
    },
    {
      doc_id: 2,
      file_number: 'VBN-MEMO-2026-021',
      station_id: station._id,
      doc_type: 'MEMO',
      title: 'Shivamogga Sub-Division Memo — Akka Pade Special Squad Schedule',
      status: 'UNDER_REVIEW',
      uploaded_by: 'SI-1',
      file_url: '/docs/memo-akka-pade.pdf',
    },
    {
      doc_id: 3,
      file_number: 'VBN-INW-2026-089',
      station_id: station._id,
      doc_type: 'INWARD_FILE',
      title: 'Inward File #VBN-2026-089 — District Court Summons Escort List',
      status: 'RECEIVED',
      uploaded_by: 'ASI-1',
      file_url: '/docs/inward-vbn-089.pdf',
    },
    {
      doc_id: 4,
      file_number: 'VBN-LVE-2026-004',
      station_id: station._id,
      doc_type: 'LEAVE_ORDER',
      title: 'Leave Sanction Order — HC-4 Casual Leave Approval',
      status: 'APPROVED',
      uploaded_by: 'CPI-1',
      file_url: '/docs/leave-order-hc4.pdf',
    },
  ]);

  // Seed configurable sample Geographical Beats & Personnel Assignments
  const seededBeats = await GeoBeat.insertMany([
    {
      beat_id: 1,
      beat_code: 'BEAT-01',
      beat_name: 'Vinobhanagara Beat 1 & 2',
      area_description: 'North-West residential & commercial sector (configurable sample boundary)',
      latitude: 13.9335,
      longitude: 75.5645,
      boundary_coords: [[13.936, 75.561], [13.936, 75.568], [13.931, 75.568], [13.931, 75.561]],
      station_id: station._id,
      duty_category: 'BEAT_PATROL',
      is_public_location: false,
      status: 'ACTIVE',
    },
    {
      beat_id: 2,
      beat_code: 'BEAT-02',
      beat_name: 'Vinobhanagara Beat 3 & 4',
      area_description: 'South-East market & junction sector (configurable sample boundary)',
      latitude: 13.9272,
      longitude: 75.5720,
      boundary_coords: [[13.930, 75.569], [13.930, 75.576], [13.924, 75.576], [13.924, 75.569]],
      station_id: station._id,
      duty_category: 'BEAT_PATROL',
      is_public_location: false,
      status: 'ACTIVE',
    },
    {
      beat_id: 3,
      beat_code: 'BEAT-03',
      beat_name: 'Gopala / Malligenahalli Beat',
      area_description: 'Outer patrol sector & highway approach',
      latitude: 13.9240,
      longitude: 75.5620,
      boundary_coords: [[13.927, 75.558], [13.927, 75.565], [13.921, 75.565], [13.921, 75.558]],
      station_id: station._id,
      duty_category: 'BEAT_PATROL',
      is_public_location: false,
      status: 'ACTIVE',
    },
    {
      beat_id: 4,
      beat_code: 'BEAT-04',
      beat_name: 'Akka Pade Patrol Zone',
      area_description: 'Public college, bus stand & women safety patrol zone',
      latitude: 13.9315,
      longitude: 75.5712,
      boundary_coords: [[13.934, 75.569], [13.934, 75.574], [13.929, 75.574], [13.929, 75.569]],
      station_id: station._id,
      duty_category: 'SPECIAL_SQUAD',
      is_public_location: true,
      status: 'ACTIVE',
    },
    {
      beat_id: 5,
      beat_code: 'BEAT-05',
      beat_name: 'District Court Complex',
      area_description: 'Court escort & summons security post',
      latitude: 13.9288,
      longitude: 75.5675,
      boundary_coords: [[13.930, 75.566], [13.930, 75.569], [13.927, 75.569], [13.927, 75.566]],
      station_id: station._id,
      duty_category: 'COURT_ESCORT',
      is_public_location: true,
      status: 'ACTIVE',
    },
    {
      beat_id: 6,
      beat_code: 'BEAT-06',
      beat_name: '112 ERSS Sector Hub',
      area_description: 'Emergency Response Support System standby point',
      latitude: 13.9345,
      longitude: 75.5745,
      boundary_coords: [[13.937, 75.572], [13.937, 75.578], [13.932, 75.578], [13.932, 75.572]],
      station_id: station._id,
      duty_category: 'BEAT_PATROL',
      is_public_location: true,
      status: 'ACTIVE',
    },
  ]);

  const beatByCode = new Map(seededBeats.map((b) => [b.beat_code, b]));
  const weekLater = new Date(tomorrowEnd);
  weekLater.setDate(weekLater.getDate() + 5);

  await GeoAssignment.insertMany([
    {
      geo_assignment_id: 1,
      beat_id: beatByCode.get('BEAT-01')._id,
      personnel_id: personnelByService.get('PC-1')._id,
      service_number: 'PC-1',
      officer_label: 'PC 1',
      designation: 'PC',
      specific_location: 'Vinobhanagara Main Circle Checkpost',
      shift: 'NIGHT',
      start_date: todayStart,
      end_date: weekLater,
      duty_type: 'Night Beat 1&2',
      status: 'ACTIVE',
      assigned_by: 'CPI-1',
    },
    {
      geo_assignment_id: 2,
      beat_id: beatByCode.get('BEAT-02')._id,
      personnel_id: personnelByService.get('PC-2')._id,
      service_number: 'PC-2',
      officer_label: 'PC 2',
      designation: 'PC',
      specific_location: 'Market Road Patrol Point',
      shift: 'NIGHT',
      start_date: todayStart,
      end_date: weekLater,
      duty_type: 'Night Beat 3&4',
      status: 'ACTIVE',
      assigned_by: 'CPI-1',
    },
    {
      geo_assignment_id: 3,
      beat_id: beatByCode.get('BEAT-04')._id,
      personnel_id: personnelByService.get('WPC-1')._id,
      service_number: 'WPC-1',
      officer_label: 'WPC 1',
      designation: 'WPC',
      specific_location: 'Bus Stand & College Gate',
      shift: 'DAY',
      start_date: todayStart,
      end_date: weekLater,
      duty_type: 'Akka Pade',
      status: 'ACTIVE',
      assigned_by: 'CPI-1',
    },
    {
      geo_assignment_id: 4,
      beat_id: beatByCode.get('BEAT-05')._id,
      personnel_id: personnelByService.get('PC-3')._id,
      service_number: 'PC-3',
      officer_label: 'PC 3',
      designation: 'PC',
      specific_location: 'Court Gate Entry',
      shift: 'DAY',
      start_date: todayStart,
      end_date: weekLater,
      duty_type: 'Court Duty',
      status: 'ACTIVE',
      assigned_by: 'CPI-1',
    },
  ]);

  // Generate initial smart duty roster for today
  await generateSmartRoster({
    dutyDate: new Date(),
    actorId: 'SYSTEM_SEED',
    actorRole: 'HRMS',
  });

  // Seed initial Attendance & Duty Completion Report
  await Attendance.insertMany([
    {
      attendance_id: 1,
      personnel_id: personnelByService.get('PC-1')._id,
      duty_date: todayStart,
      shift: 'DAY',
      status: 'PRESENT',
      marked_by: 'ASI-1',
      remarks: 'Reported on time for Court Duty',
    },
    {
      attendance_id: 2,
      personnel_id: personnelByService.get('WPC-1')._id,
      duty_date: todayStart,
      shift: 'DAY',
      status: 'PRESENT',
      marked_by: 'ASI-1',
      remarks: 'Akka Pade patrol briefing completed',
    },
    {
      attendance_id: 3,
      personnel_id: personnelByService.get('PC-2')._id,
      duty_date: todayStart,
      shift: 'NIGHT',
      status: 'PRESENT',
      marked_by: 'HC-1',
      remarks: 'Night ERSS briefing checked',
    },
  ]);

  await DutyReport.create({
    report_id: 1,
    submitted_by: personnelByService.get('ASI-1')._id,
    duty_date: todayStart,
    shift: 'DAY',
    completion_status: 'COMPLETED',
    remarks: 'Day Court Duty and Akka Pade patrol completed without incident.',
  });

  await AuditLog.create({
    actor_id: 'SYSTEM_SEED',
    actor_role: 'SYSTEM',
    action: 'DATABASE_SEED',
    target_collection: 'police_stations',
    target_id: '1',
    reason: 'Initialized Vinobhanagara Police Station with 40 numbered personnel, 6 ranks, 10 duty roles, and sample availability records.',
    changes: { personnel_count: 40, ranks_count: 6, duty_roles_count: 10 },
  });

  return { skipped: false, count: insertedPersonnel.length };
}

if (require.main === module) {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/police360';
  mongoose
    .connect(uri)
    .then(async () => {
      console.log('Connected to MongoDB:', uri);
      const res = await seedDatabase(true);
      console.log('Seed completed:', res);
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
