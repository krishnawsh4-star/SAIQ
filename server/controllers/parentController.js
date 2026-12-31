const { query } = require('../config/pg');
const {
  mapAttendanceRecord,
  mapNotification,
  mapStudentProfile,
  fetchUsersMap,
  fetchClassesMap,
  fetchSubjectsMap,
} = require('../services/pgHelpers');
const { getStudentAttendanceIntelligence } = require('../services/intelligenceService');
const { createNotification } = require('../services/notificationService');

// @desc    Get linked children for parent
// @route   GET /api/parent/children
// @access  Parent
const getLinkedChildren = async (req, res) => {
  try {
    const { rows: links } = await query(
      'SELECT * FROM parent_student_links WHERE parent_id = $1',
      [req.user._id]
    );
    const studentIds = links.map((l) => l.student_id);
    if (studentIds.length === 0) {
      return res.json({ success: true, count: 0, children: [] });
    }

    const [studentsMap, profRes] = await Promise.all([
      fetchUsersMap(studentIds),
      query('SELECT * FROM student_profiles WHERE user_id = ANY($1::text[])', [studentIds]),
    ]);
    const classMap = await fetchClassesMap(profRes.rows.map((p) => p.class_id));
    const profByUser = new Map(
      profRes.rows.map((p) => [p.user_id, mapStudentProfile(p, { classMap })])
    );

    const childrenData = await Promise.all(
      links.map(async (link) => {
        const studentUser = studentsMap.get(link.student_id);
        if (!studentUser) return null;
        const profile = profByUser.get(link.student_id);
        const intelligence = await getStudentAttendanceIntelligence(link.student_id);

        const { rows: absRows } = await query(
          `SELECT * FROM attendance_records
           WHERE student_id = $1 AND status = 'absent'
           ORDER BY date DESC LIMIT 3`,
          [link.student_id]
        );
        const subjectMap = await fetchSubjectsMap(absRows.map((r) => r.subject_id));
        const recentAbsences = absRows.map((r) => mapAttendanceRecord(r, { subjectMap }));

        return {
          linkId: link.id,
          studentId: studentUser._id,
          name: studentUser.name,
          email: studentUser.email,
          avatar: studentUser.avatar,
          rollNumber: profile?.rollNumber,
          className: profile?.classId?.name,
          classCode: profile?.classId?.code,
          relationship: link.relationship,
          overallPercentage: intelligence.overallPercentage,
          totalConducted: intelligence.totalConducted,
          totalPresent: intelligence.totalPresent,
          totalAbsent: intelligence.totalAbsent,
          isBelowThreshold: intelligence.isBelowThreshold,
          minimumRequiredThreshold: intelligence.minimumRequiredThreshold,
          subjectBreakdown: intelligence.subjectBreakdown,
          recentAbsences,
        };
      })
    );

    const filtered = childrenData.filter(Boolean);
    res.json({ success: true, count: filtered.length, children: filtered });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get parent notifications and alert history
// @route   GET /api/parent/notifications
// @access  Parent
const getParentNotifications = async (req, res) => {
  try {
    const { channel } = req.query;
    const params = [req.user._id];
    let sql = 'SELECT * FROM notifications WHERE recipient_id = $1';
    if (channel) {
      params.push(channel);
      sql += ` AND channel = $${params.length}`;
    }
    sql += ' ORDER BY created_at DESC LIMIT 100';

    const [notifRes, countRes] = await Promise.all([
      query(sql, params),
      query(
        `SELECT COUNT(*)::int AS cnt FROM notifications
         WHERE recipient_id = $1 AND requires_acknowledgement = TRUE AND acknowledged = FALSE`,
        [req.user._id]
      ),
    ]);

    const notifications = notifRes.rows.map(mapNotification);
    const unacknowledgedCount = countRes.rows[0]?.cnt || 0;

    res.json({
      success: true,
      unacknowledgedCount,
      count: notifications.length,
      notifications,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Parent acknowledges critical attendance alert
// @route   POST /api/parent/notifications/:id/acknowledge
// @access  Parent
const acknowledgeAlert = async (req, res) => {
  try {
    const { note } = req.body;
    const { rows } = await query(
      `UPDATE notifications SET
        acknowledged = TRUE,
        acknowledged_at = NOW(),
        acknowledged_by_id = $1,
        acknowledgement_note = $2,
        is_read = TRUE,
        updated_at = NOW()
       WHERE id = $3 AND recipient_id = $1
       RETURNING *`,
      [req.user._id, note || 'Acknowledged by parent.', req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    res.json({
      success: true,
      message: 'Alert successfully acknowledged and logged for institutional records.',
      notification: mapNotification(rows[0]),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Parent sends direct note/inquiry to college faculty/staff
// @route   POST /api/parent/contact-college
// @access  Parent
const contactCollege = async (req, res) => {
  try {
    const { studentId, subject, message, urgency } = req.body;

    const { rows: linkRows } = await query(
      'SELECT * FROM parent_student_links WHERE parent_id = $1 AND student_id = $2 LIMIT 1',
      [req.user._id, studentId]
    );

    if (linkRows.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: Student is not linked to your account.',
      });
    }

    const studentsMap = await fetchUsersMap([studentId]);
    const studentName = studentsMap.get(studentId)?.name || 'your child';

    await createNotification({
      recipientId: req.user._id,
      type: 'parent_inquiry',
      title: `Inquiry Dispatched: ${subject}`,
      message: `Your message regarding ${studentName} has been transmitted to the Academic Coordinator office. Reference urgency: ${urgency || 'Normal'}.`,
      data: { studentId, subject, message },
      channel: 'in_app',
    });

    res.status(201).json({
      success: true,
      message: 'Your inquiry has been successfully transmitted to the Academic Department.',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getLinkedChildren,
  getParentNotifications,
  acknowledgeAlert,
  contactCollege,
};
