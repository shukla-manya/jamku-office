const mongoose = require('mongoose');

const checklistItemSchema = new mongoose.Schema(
  {
    stepName: { type: String, required: true },
    isMandatory: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { _id: false }
);

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    checklist: [checklistItemSchema],
    recurringMonthly: { type: Boolean, default: false },
    recurringYearly: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Service', serviceSchema);
