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
  { duty_role_id: 5,  duty_name: 'Akka Pade',      duty_category: 'SPECIAL_SQUAD',   required_rank: 'WPC', required_personnel: 4, default_shift: 'DAY',   location: 'Women Safety Patrol Zone', requires_female: true },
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

  const MALE_FIRST = ['Arjun', 'Pradeep', 'Raghavendra', 'Kiran', 'Mahesh', 'Santosh', 'Naveen', 'Vikram', 'Harish', 'Deepak', 'Suresh', 'Chetan', 'Vinay', 'Manjunath', 'Rohan', 'Karthik', 'Ashok', 'Girish', 'Puneeth', 'Darshan', 'Shashank', 'Nithin', 'Pavan', 'Rakesh', 'Bharath', 'Yogesh', 'Lokesh', 'Umesh', 'Anil', 'Sachin', 'Ganesh', 'Mohan', 'Prakash', 'Tejas', 'Adithya', 'Siddharth'];
  const FEMALE_FIRST = ['Kavya', 'Deepa', 'Ananya', 'Nethra', 'Sahana', 'Divya', 'Spoorthi', 'Meghana'];
  const LAST_NAMES = ['Hegde', 'Gowda', 'Kulkarni', 'Naik', 'Shetty', 'Bhat', 'Rao', 'Patil', 'Murthy', 'Deshpande', 'Joshi', 'Kamath', 'Poojary', 'Urs', 'achar', 'Reddy'];
  const QUALIFICATIONS = [
    ['M.A. Criminology', 'Kuvempu University, Shivamogga'],
    ['B.A. Political Science', 'Sahyadri Arts College, Shivamogga'],
    ['B.Sc. Computer Science', 'DVS College of Arts & Science, Shivamogga'],
    ['B.Com', 'ATNCC College, Shivamogga'],
    ['LL.B.', 'National Law College, Shivamogga'],
    ['B.E. Electronics', 'JNNCE, Shivamogga'],
    ['M.Sc. Forensic Science', 'Karnataka University, Dharwad'],
    ['B.A. History & Sociology', 'Government First Grade College, Bhadravathi'],
  ];
  const HOBBY_POOL = ['Reading', 'Photography', 'Gardening', 'Classical Music', 'Trekking', 'Chess', 'Cycling', 'Sketching', 'Yoga', 'Travelling'];
  const SPORT_POOL = ['Cricket', 'Badminton', 'Athletics', 'Volleyball', 'Kabaddi', 'Table Tennis', 'Swimming', 'Football'];
  const INTEREST_POOL = ['Cyber Forensics', 'Community Policing', 'Traffic Analytics', 'Youth Outreach', 'Disaster Response', 'Women & Child Safety', 'Beat Intelligence', 'Legal Procedure'];
  const SKILL_POOL = ['CCTNS Operations', 'First Aid & CPR', 'Crowd Management', 'Digital Evidence Handling', 'Conflict De-escalation', 'Defensive Driving', 'Public Speaking', 'GIS Beat Mapping'];
  const COMMUNITY_POOL = ['School Road-Safety Awareness', 'Blood Donation Camp Volunteer', 'Senior Citizen Beat Outreach', 'Youth Anti-Drug Campaign', 'Neighborhood Watch Coordination'];
  const LANG_SETS = [
    ['Kannada', 'English', 'Hindi'],
    ['Kannada', 'English', 'Tulu'],
    ['Kannada', 'English', 'Telugu', 'Hindi'],
    ['Kannada', 'English', 'Marathi'],
  ];

  for (const def of RANK_DEFINITIONS) {
    const rankDoc = rankByAbbr.get(def.abbreviation);
    const gender = def.abbreviation === 'WPC' ? 'Female' : 'Male';
    const roleAccess =
      def.abbreviation === 'CPI'
        ? ['CPI', 'CSI', 'HRMS']
        : [def.abbreviation];

    for (let i = 1; i <= def.sanctioned; i++) {
      const idx = nextPersonnelId;
      const isWomanHC = def.abbreviation === 'HC' && i >= def.sanctioned - 1;
      const itemGender = isWomanHC ? 'Female' : gender;
      const firstName =
        itemGender === 'Female'
          ? FEMALE_FIRST[(i - 1) % FEMALE_FIRST.length]
          : MALE_FIRST[(idx - 1) % MALE_FIRST.length];
      const lastName = LAST_NAMES[(idx * 3 + i) % LAST_NAMES.length];
      const fullName = `${firstName} ${lastName.charAt(0).toUpperCase() + lastName.slice(1)}`;
      const qual = QUALIFICATIONS[idx % QUALIFICATIONS.length];
      const svcNo = `${def.abbreviation}-${i}`;
      const dobYear = def.hierarchy_level <= 2 ? 1978 + (idx % 8) : def.hierarchy_level <= 4 ? 1983 + (idx % 9) : 1990 + (idx % 9);
      const dob = new Date(dobYear, (idx * 2) % 12, 5 + (idx % 22));
      const joinYear = Math.max(dobYear + 21, 2012 + (idx % 10));
      const joinDate = new Date(joinYear, idx % 12, 10 + (i % 15));

      let repName = 'HC 1';
      let repSvc = 'HC-1';
      let supRank = 'HC';
      if (def.abbreviation === 'CPI') {
        repName = 'District SP / HRMS';
        repSvc = 'HRMS';
        supRank = 'SP';
      } else if (def.abbreviation === 'SI') {
        repName = 'CPI 1';
        repSvc = 'CPI-1';
        supRank = 'CPI';
      } else if (def.abbreviation === 'ASI') {
        repName = 'SI 1';
        repSvc = 'SI-1';
        supRank = 'SI';
      } else if (def.abbreviation === 'HC') {
        repName = 'ASI 1';
        repSvc = 'ASI-1';
        supRank = 'ASI';
      }

      const emFirst = FEMALE_FIRST[(idx + 2) % FEMALE_FIRST.length];
      const emName = `${emFirst} ${lastName.charAt(0).toUpperCase() + lastName.slice(1)}`;
      const phoneTail = String(10000 + idx).slice(-5);
      const emTail = String(20000 + idx).slice(-5);

      personnelPayloads.push({
        personnel_id: nextPersonnelId++,
        service_number: svcNo,
        name: fullName,
        rank_id: rankDoc._id,
        station_id: station._id,
        gender: itemGender,
        date_of_birth: dob,
        department: i % 4 === 0 ? 'Crime & Investigation' : i % 3 === 0 ? 'Traffic & Beat Patrol' : 'Law & Order',
        police_station_name: 'Vinobhanagara Police Station',
        district: 'Shivamogga',
        employment_status: 'ACTIVE',
        mobile_number: `+91 90000 ${phoneTail}`,
        email: `${svcNo.toLowerCase().replace('-', '')}.demo@ksp-police360.in`,
        residential_address: `Qtr No. ${100 + idx}, Police Quarters, Vinobhanagara, Shivamogga - 577204`,
        emergency_contact: `${emName} (+91 90001 ${emTail})`,
        emergency_contact_name: emName,
        emergency_contact_number: `+91 90001 ${emTail}`,
        reporting_officer_name: repName,
        reporting_officer_service_number: repSvc,
        supervisory_rank: supRank,
        assigned_police_station: 'Vinobhanagara Police Station',
        login_user_id: svcNo,
        account_status: 'ACTIVE',
        total_duties: (i % 5) + 8,
        night_duties: i % 4,
        password_hash: defaultPasswordHash,
        role_access: roleAccess,
        joining_date: joinDate,
        education: {
          highest_qualification: qual[0],
          institution: qual[1],
          certifications: [
            SKILL_POOL[idx % SKILL_POOL.length],
            'CCTNS & Digital Policing Certification',
          ],
          professional_training: [
            'Karnataka Police Academy Induction Course',
            def.abbreviation === 'WPC' ? 'Akka Pade Women & Child Safety Training' : 'Smart Beat & Emergency Response Drill',
          ],
        },
        interests: {
          hobbies: [
            HOBBY_POOL[idx % HOBBY_POOL.length],
            HOBBY_POOL[(idx + 3) % HOBBY_POOL.length],
            HOBBY_POOL[(idx + 6) % HOBBY_POOL.length],
          ],
          favourite_sports: [
            SPORT_POOL[idx % SPORT_POOL.length],
            SPORT_POOL[(idx + 2) % SPORT_POOL.length],
          ],
          areas_of_interest: [
            INTEREST_POOL[idx % INTEREST_POOL.length],
            INTEREST_POOL[(idx + 4) % INTEREST_POOL.length],
          ],
          languages_known: LANG_SETS[idx % LANG_SETS.length],
          special_skills: [
            SKILL_POOL[idx % SKILL_POOL.length],
            SKILL_POOL[(idx + 3) % SKILL_POOL.length],
          ],
          community_activities: [
            COMMUNITY_POOL[idx % COMMUNITY_POOL.length],
          ],
        },
        achievements: {
          awards: idx % 3 === 0 ? [`District SP Commendation Badge (${2022 + (idx % 4)})`] : [`Best Beat Discipline Recognition (${2023 + (idx % 3)})`],
          professional_achievements: [`Zero-pending warrant disposal milestone (${svcNo})`],
          training_achievements: [`Top 10% in Annual Physical & Drill Assessment (${2024 + (idx % 2)})`],
          commendations: [`Appreciation Certificate for Festival Bandobast Duty`],
        },
        service_register: {
          posting_history: [
            `Shivamogga Rural PS (${joinYear} - ${joinYear + 2})`,
            `Vinobhanagara Police Station (${joinYear + 2} - Present)`,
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

  // Ensure 1-week demo roster, attendance history, and handover notes exist
  await ensureWeeklyDemoData();

  return { skipped: false, count: insertedPersonnel.length };
}

async function ensureWeeklyDemoData() {
  const { Roster, DutyAssignment, Attendance, Personnel, AuditLog } = require('./models');
  const weeklyCount = await Roster.countDocuments({ roster_type: 'WEEKLY' });
  if (weeklyCount > 0) return { skipped: true };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastWeekStart = new Date(today);
  lastWeekStart.setDate(today.getDate() - 7);

  // 1. Generate & publish Previous Week (7 days) so Night <-> Day rotation has real history
  const prevRoster = await generateSmartRoster({
    dutyDate: lastWeekStart,
    startDate: lastWeekStart,
    rosterType: 'WEEKLY',
    actorId: 'SYSTEM_WEEK_DEMO',
    actorRole: 'HRMS',
  });
  if (prevRoster?._id) {
    await Roster.updateOne({ _id: prevRoster._id }, { $set: { roster_status: 'PUBLISHED' } });
    await DutyAssignment.updateMany(
      { roster_id: prevRoster._id, assignment_status: 'PROPOSED' },
      { $set: { assignment_status: 'ASSIGNED' } }
    );
  }

  // 2. Generate & publish Current Week (7 days)
  const curRoster = await generateSmartRoster({
    dutyDate: today,
    startDate: today,
    rosterType: 'WEEKLY',
    actorId: 'SYSTEM_WEEK_DEMO',
    actorRole: 'HRMS',
  });
  if (curRoster?._id) {
    await Roster.updateOne({ _id: curRoster._id }, { $set: { roster_status: 'PUBLISHED' } });
    await DutyAssignment.updateMany(
      { roster_id: curRoster._id, assignment_status: 'PROPOSED' },
      { $set: { assignment_status: 'ASSIGNED' } }
    );
  }

  // 3. Populate 7 days of Attendance history (non-destructive, skip existing dates)
  const officers = await Personnel.find({ employment_status: 'ACTIVE' }).limit(20).lean();
  const lastAtt = await Attendance.findOne().sort({ attendance_id: -1 }).lean();
  let nextAttId = (lastAtt?.attendance_id || 0) + 1;
  const statuses = ['PRESENT', 'ON_DUTY', 'PRESENT', 'PRESENT', 'ON_POST', 'WEEKLY_OFF', 'PRESENT'];

  for (let d = 1; d <= 6; d++) {
    const dayDate = new Date(today);
    dayDate.setDate(today.getDate() - d);
    const dateKey = `${dayDate.getFullYear()}-${String(dayDate.getMonth() + 1).padStart(2, '0')}-${String(dayDate.getDate()).padStart(2, '0')}`;
    for (let idx = 0; idx < officers.length; idx++) {
      const off = officers[idx];
      const exists = await Attendance.findOne({ personnel_id: off._id, date_key: dateKey }).lean();
      if (exists) continue;
      const st = statuses[(idx + d) % statuses.length];
      await Attendance.create({
        attendance_id: nextAttId++,
        personnel_id: off._id,
        duty_date: dayDate,
        date_key: dateKey,
        shift: (idx + d) % 3 === 0 ? 'NIGHT' : 'DAY',
        status: st,
        check_in_time: st === 'WEEKLY_OFF' ? '' : '08:05',
        marked_by: 'HC-1',
        verification_status: 'VERIFIED',
        verified_by: 'ASI-1',
        verified_at: dayDate,
        remarks: 'Weekly demo attendance record',
      }).catch(() => {});
    }
  }

  // 4. Add realistic Shift Handover demo notes if none exist
  const hoCount = await AuditLog.countDocuments({ action: 'SHIFT_HANDOVER_NOTE' });
  if (hoCount === 0) {
    await AuditLog.create([
      {
        actor_id: 'PC-1',
        actor_role: 'PC',
        action: 'SHIFT_HANDOVER_NOTE',
        target_collection: 'duty_reports',
        target_id: 'PC-1',
        reason: '[DAY HANDOVER @ Court Duty] PC-1: Court premises peaceful, all barricades intact.',
        changes: { service_number: 'PC-1', shift: 'DAY', location: 'Court Duty', note: 'Court premises peaceful, all barricades intact.' },
      },
      {
        actor_id: 'HC-1',
        actor_role: 'HC',
        action: 'SHIFT_HANDOVER_NOTE',
        target_collection: 'duty_reports',
        target_id: 'HC-1',
        reason: '[NIGHT HANDOVER @ Main Circle Beat] HC-1: Night patrol completed, handed over keys to Day SHO.',
        changes: { service_number: 'HC-1', shift: 'NIGHT', location: 'Main Circle Beat', note: 'Night patrol completed, handed over keys to Day SHO.' },
      },
    ]);
  }

  return { skipped: false };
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

module.exports = { seedDatabase, ensureWeeklyDemoData };
