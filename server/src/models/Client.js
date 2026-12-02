const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    tags: [{ type: String, trim: true }],
    services: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
    notes: { type: String, default: '' },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Client', clientSchema);
