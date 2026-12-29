const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    type: {
      type: String,
      enum: [
        'attendance_marked',
        'absence_alert',
        'shortage_warning',
        'continuous_absence',
        'weekly_digest',
        'leave_update',
        'new_resource',
        'schedule_change',
        'substitute_assigned',
        'parent_inquiry',
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    // Distinguish actual in-app notifications from simulated SMS/Email channels (Correction #3)
    channel: {
      type: String,
      enum: ['in_app', 'sms_simulated', 'email_simulated'],
      default: 'in_app',
    },
    isSimulatedAlert: {
      type: Boolean,
      default: false,
    },
    simulatedDelivery: {
      destination: { type: String, default: '' },
      providerStatus: { type: String, default: 'DELIVERED (SIMULATED)' },
      sentAt: { type: Date, default: Date.now },
    },
    // Duplicate prevention key (e.g., 'shortage_studentId_date' or 'absence_studentId_date')
    deduplicationKey: {
      type: String,
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    // Parent Acknowledgement workflow (Correction #3)
    requiresAcknowledgement: {
      type: Boolean,
      default: false,
    },
    acknowledged: {
      type: Boolean,
      default: false,
    },
    acknowledgedAt: {
      type: Date,
    },
    acknowledgedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    acknowledgementNote: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, isRead: 1 });
notificationSchema.index({ deduplicationKey: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
