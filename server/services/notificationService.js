const Notification = require('../models/Notification');
const ParentStudentLink = require('../models/ParentStudentLink');
const User = require('../models/User');
const SystemSettings = require('../models/SystemSettings');

/**
 * Dispatch an in-app notification with duplicate prevention
 */
const createNotification = async ({
  recipientId,
  senderId = null,
  type,
  title,
  message,
  data = {},
  channel = 'in_app',
  isSimulatedAlert = false,
  simulatedDelivery = null,
  requiresAcknowledgement = false,
  deduplicationKey = null,
}) => {
  try {
    // Check duplicate key if provided
    if (deduplicationKey) {
      const existing = await Notification.findOne({
        recipient: recipientId,
        deduplicationKey,
      });
      if (existing) {
        return { created: false, notification: existing, duplicate: true };
      }
    }

    const notification = await Notification.create({
      recipient: recipientId,
      sender: senderId,
      type,
      title,
      message,
      data,
      channel,
      isSimulatedAlert,
      simulatedDelivery: simulatedDelivery || {
        destination: 'In-App Notification Center',
        providerStatus: 'DELIVERED (SYSTEM)',
        sentAt: new Date(),
      },
      requiresAcknowledgement,
      deduplicationKey,
    });

    return { created: true, notification, duplicate: false };
  } catch (error) {
    console.error('Notification Creation Error:', error);
    throw error;
  }
};

/**
 * Trigger alerts for parents when a student is absent or drops below threshold
 */
const triggerParentAbsenceOrShortageAlert = async ({
  studentId,
  subjectName,
  date,
  isShortage = false,
  currentPercentage = null,
  threshold = 75,
}) => {
  const settings = await SystemSettings.findOne();
  const rules = settings?.parentNotificationRules;

  // Find linked parent(s)
  const links = await ParentStudentLink.find({ student: studentId }).populate('parent student');
  if (!links || links.length === 0) return;

  const studentUser = links[0].student;
  const dateStr = new Date(date).toISOString().split('T')[0];

  for (const link of links) {
    const parentUser = link.parent;

    if (isShortage) {
      // Shortage alert: deduplicate per student per week
      const weekOfYear = Math.floor(new Date().getDate() / 7);
      const dedupKey = `shortage_${studentId}_${weekOfYear}`;

      const title = `Attendance Shortage Notice: ${studentUser.name}`;
      const msg = `Academic alert for ${studentUser.name}: Current attendance is ${currentPercentage}%, which is below the institutional threshold of ${threshold}%. Please review subject details.`;

      // 1. Create In-App Notification
      await createNotification({
        recipientId: parentUser._id,
        type: 'shortage_warning',
        title,
        message: msg,
        data: { studentId, currentPercentage, threshold },
        channel: 'in_app',
        isSimulatedAlert: false,
        requiresAcknowledgement: true,
        deduplicationKey: dedupKey,
      });

      // 2. Create Simulated SMS Notification (Correction #3: clearly labeled)
      if (rules?.enableSimulatedSmsEmailPreviews) {
        await createNotification({
          recipientId: parentUser._id,
          type: 'shortage_warning',
          title: `[SMS PREVIEW] ${title}`,
          message: `SAIQ ALERT: ${studentUser.name} attendance dropped to ${currentPercentage}%. Min req: ${threshold}%. Log into SAIQ Parent Portal for details.`,
          data: { studentId, currentPercentage, threshold },
          channel: 'sms_simulated',
          isSimulatedAlert: true,
          simulatedDelivery: {
            destination: parentUser.phone || '+1 (555) 019-2834',
            providerStatus: 'SIMULATED DISPATCH via SAIQ Telephony Gateway',
            sentAt: new Date(),
          },
          requiresAcknowledgement: false,
          deduplicationKey: `sms_${dedupKey}`,
        });
      }
    } else {
      // Single absence alert
      const dedupKey = `absence_${studentId}_${subjectName}_${dateStr}`;
      const title = `Absence Recorded: ${studentUser.name} (${subjectName})`;
      const msg = `${studentUser.name} was marked absent for ${subjectName} on ${new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}.`;

      await createNotification({
        recipientId: parentUser._id,
        type: 'absence_alert',
        title,
        message: msg,
        data: { studentId, subjectName, date },
        channel: 'in_app',
        isSimulatedAlert: false,
        requiresAcknowledgement: false,
        deduplicationKey: dedupKey,
      });

      if (rules?.enableSimulatedSmsEmailPreviews) {
        await createNotification({
          recipientId: parentUser._id,
          type: 'absence_alert',
          title: `[SMS PREVIEW] Absence Alert`,
          message: `SAIQ: ${studentUser.name} was marked absent for ${subjectName} on ${dateStr}.`,
          data: { studentId, subjectName, date },
          channel: 'sms_simulated',
          isSimulatedAlert: true,
          simulatedDelivery: {
            destination: parentUser.phone || '+1 (555) 019-2834',
            providerStatus: 'SIMULATED DISPATCH via SAIQ Telephony Gateway',
            sentAt: new Date(),
          },
          requiresAcknowledgement: false,
          deduplicationKey: `sms_${dedupKey}`,
        });
      }
    }
  }
};

module.exports = {
  createNotification,
  triggerParentAbsenceOrShortageAlert,
};
