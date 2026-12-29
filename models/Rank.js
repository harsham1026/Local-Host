const mongoose = require('mongoose');

const rankSchema = new mongoose.Schema(
  {
    rank_id: { type: Number, required: true, unique: true },
    rank_name: { type: String, required: true, trim: true },
    abbreviation: { type: String, required: true, unique: true, trim: true },
    hierarchy_level: { type: Number, required: true },
  },
  { collection: 'ranks', timestamps: true }
);

module.exports = mongoose.model('RANK', rankSchema);
