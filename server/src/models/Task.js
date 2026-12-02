const mongoose = require('mongoose');

const taskChecklistSchema = new mongoose.Schema(
  {
    stepName: { type: String, required: true },
    isMandatory: { type: Boolean, default: true },
    done: { type: Boolean, default: false },
    completedAt: { type: Date },
  },
  { _id: false }
);

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'blocked', 'completed', 'cancelled'],
      default: 'pending',
    },
    blockedReason: { type: String, default: '' },
    priority: {
      type: String,
      enum: ['low', 'normal', 'high'],
      default: 'normal',
    },
    deadline: { type: Date, required: true },
    checklist: [taskChecklistSchema],
    source: { type: String, enum: ['manual', 'recurring'], default: 'manual' },
    recurrenceKey: { type: String, index: true },
  },
  { timestamps: true }
);

taskSchema.index({ clientId: 1, deadline: 1 });
taskSchema.index({ assignedTo: 1, status: 1 });

module.exports = mongoose.model('Task', taskSchema);
