const mongoose = require('mongoose');

const availabilitySchema = new mongoose.Schema(
  {
    availability_id: { type: Number, required: true, unique: true },
    personnel_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PERSONNEL',
      required: true,
    },
    start_date: { type: Date, required: true },
    end_date: { type: Date, required: true },
    availability_type: {
      type: String,
      enum: ['AVAILABLE', 'W_OFF', 'LEAVE', 'CL', 'TRAINING', 'OOD', 'ABSENT'],
      required: true,
    },
    remarks: { type: String, default: '' },
  },
  { collection: 'availabilities', timestamps: true }
);

module.exports = mongoose.model('AVAILABILITY', availabilitySchema);
