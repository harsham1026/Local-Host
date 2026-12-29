const mongoose = require('mongoose');

const personnelSchema = new mongoose.Schema(
  {
    personnel_id: { type: Number, required: true, unique: true },
    service_number: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    rank_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RANK',
      required: true,
    },
    station_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'POLICE_STATION',
      required: true,
    },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], default: 'Male' },
    date_of_birth: { type: Date, default: null },
    profile_photo: { type: String, default: '' },
    department: { type: String, trim: true, default: 'Law & Order' },
    police_station_name: { type: String, trim: true, default: '' },
    district: { type: String, trim: true, default: 'Shivamogga' },
    employment_status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'RETIRED', 'TRANSFERRED'],
      default: 'ACTIVE',
    },
    mobile_number: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, default: '' },
    residential_address: { type: String, trim: true, default: '' },
    emergency_contact: { type: String, trim: true, default: '' },
    emergency_contact_name: { type: String, trim: true, default: '' },
    emergency_contact_number: { type: String, trim: true, default: '' },
    education: {
      highest_qualification: { type: String, trim: true, default: '' },
      institution: { type: String, trim: true, default: '' },
      certifications: { type: [String], default: [] },
      professional_training: { type: [String], default: [] },
    },
    interests: {
      hobbies: { type: [String], default: [] },
      favourite_sports: { type: [String], default: [] },
      areas_of_interest: { type: [String], default: [] },
      languages_known: { type: [String], default: [] },
      special_skills: { type: [String], default: [] },
      community_activities: { type: [String], default: [] },
    },
    achievements: {
      awards: { type: [String], default: [] },
      professional_achievements: { type: [String], default: [] },
      training_achievements: { type: [String], default: [] },
      commendations: { type: [String], default: [] },
    },
    reporting_officer_name: { type: String, trim: true, default: '' },
    reporting_officer_service_number: { type: String, trim: true, default: '' },
    supervisory_rank: { type: String, trim: true, default: '' },
    assigned_police_station: { type: String, trim: true, default: '' },
    login_user_id: { type: String, trim: true, default: '' },
    account_status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE'],
      default: 'ACTIVE',
    },
    last_login: { type: Date, default: null },
    total_duties: { type: Number, default: 0, min: 0 },
    night_duties: { type: Number, default: 0, min: 0 },
    password_hash: { type: String, required: true },
    token_version: { type: Number, default: 0 },
    force_password_reset: { type: Boolean, default: false },
    role_access: {
      type: [String],
      default: [],
    },
    joining_date: { type: Date, default: () => new Date('2020-06-15') },
    service_register: {
      posting_history: { type: [String], default: [] },
      promotions: { type: [String], default: [] },
      transfers: { type: [String], default: [] },
      training_records: { type: [String], default: [] },
    },
  },
  { collection: 'personnel', timestamps: true }
);

module.exports = mongoose.model('PERSONNEL', personnelSchema);
