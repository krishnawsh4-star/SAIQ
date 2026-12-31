const { query } = require('../config/pg');
const {
  mapNotification,
  mapSystemSettings,
  fetchUsersMap,
} = require('./pgHelpers');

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
    if (deduplicationKey) {
      const { rows: existingRows } = await query(
        'SELECT * FROM notifications WHERE recipient_id = $1 AND deduplication_key = $2 LIMIT 1',
        [recipientId, deduplicationKey]
      );
      if (existingRows.length > 0) {
        return { created: false, notification: mapNotification(existingRows[0]), duplicate: true };
      }
    }

    const delivery = simulatedDelivery || {
      destination: 'In-App Notification Center',
      providerStatus: 'DELIVERED (SYSTEM)',
      sentAt: new Date(),
    };

    const { rows } = await query(
      `INSERT INTO notifications (
        recipient_id, sender_id, type, title, message, data, channel,
        is_simulated_alert, simulated_delivery, requires_acknowledgement, deduplication_key
      ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9::jsonb,$10,$11)
      RETURNING *`,
      [
        recipientId,
        senderId,
        type,
        title,
        message,
        JSON.stringify(data || {}),
        channel,
        Boolean(isSimulatedAlert),
        JSON.stringify(delivery),
        Boolean(requiresAcknowledgement),
        deduplicationKey,
      ]
    );

    return { created: true, notification: mapNotification(rows[0]), duplicate: false };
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
  const { rows: settingsRows } = await query('SELECT * FROM system_settings LIMIT 1');
  const settings = mapSystemSettings(settingsRows[0]);
  const rules = settings?.parentNotificationRules;

  const { rows: linkRows } = await query(
    'SELECT * FROM parent_student_links WHERE student_id = $1',
    [studentId]
  );
  if (!linkRows || linkRows.length === 0) return;

  const userIds = [
    ...linkRows.map((l) => l.parent_id),
    ...linkRows.map((l) => l.student_id),
  ];
  const usersMap = await fetchUsersMap(userIds);
  const studentUser = usersMap.get(linkRows[0].student_id);
  if (!studentUser) return;

  const dateStr = new Date(date).toISOString().split('T')[0];

  for (const link of linkRows) {
    const parentUser = usersMap.get(link.parent_id);
    if (!parentUser) continue;

    if (isShortage) {
      const weekOfYear = Math.floor(new Date().getDate() / 7);
      const dedupKey = `shortage_${studentId}_${weekOfYear}`;

      const title = `Attendance Shortage Notice: ${studentUser.name}`;
      const msg = `Academic alert for ${studentUser.name}: Current attendance is ${currentPercentage}%, which is below the institutional threshold of ${threshold}%. Please review subject details.`;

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
