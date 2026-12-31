const { query } = require('../config/pg');
const {
  mapTeacherProfile,
  mapTimetable,
  fetchUsersMap,
  fetchSubjectsMap,
  fetchClassesMap,
} = require('../services/pgHelpers');
const { createNotification } = require('../services/notificationService');

// @desc    Get all faculty members with availability status
// @route   GET /api/coordinator/faculty-availability
// @access  Coordinator, Admin, Teacher
const getFacultyAvailability = async (req, res) => {
  try {
    const { rows } = await query('SELECT * FROM teacher_profiles ORDER BY faculty_id ASC');

    const [userMap, subjectMap, classMap] = await Promise.all([
      fetchUsersMap(rows.map((p) => p.user_id)),
      fetchSubjectsMap(rows.flatMap((p) => p.assigned_subject_ids || [])),
      fetchClassesMap(rows.flatMap((p) => p.assigned_class_ids || [])),
    ]);

    const list = rows.map((row) => {
      const p = mapTeacherProfile(row, { userMap, subjectMap, classMap });
      return {
        profileId: p._id,
        userId: p.user?._id,
        name: p.user?.name,
        email: p.user?.email,
        phone: p.user?.phone,
        facultyId: p.facultyId,
        department: p.department,
        designation: p.designation,
        availabilityStatus: p.availabilityStatus,
        statusRemarks: p.statusRemarks,
        officeHours: p.officeHours,
        cabinNumber: p.cabinNumber,
        subjects: p.assignedSubjects,
        classes: p.assignedClasses,
      };
    });

    res.json({ success: true, count: list.length, faculty: list });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Teacher updates their own availability
// @route   PUT /api/coordinator/my-availability
// @access  Teacher
const updateMyAvailability = async (req, res) => {
  try {
    const { status, remarks } = req.body;

    const { rows } = await query(
      `UPDATE teacher_profiles
       SET availability_status = $1, status_remarks = $2, updated_at = NOW()
       WHERE user_id = $3
       RETURNING *`,
      [status, remarks || '', req.user._id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Teacher profile not found.' });
    }

    res.json({
      success: true,
      message: `Your status has been updated to '${status}'.`,
      profile: mapTeacherProfile(rows[0]),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get timetable with substitute assignments & vacancies
// @route   GET /api/coordinator/timetable
// @access  Authenticated
const getTimetable = async (req, res) => {
  try {
    const { day, classId } = req.query;
    const conditions = [];
    const params = [];
    if (day) {
      params.push(day);
      conditions.push(`day_of_week = $${params.length}`);
    }
    if (classId) {
      params.push(classId);
      conditions.push(`class_id = $${params.length}`);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [slotRes, leaveRes] = await Promise.all([
      query(`SELECT * FROM timetables ${where} ORDER BY day_of_week ASC, time_slot ASC`, params),
      query(
        `SELECT DISTINCT user_id FROM teacher_profiles WHERE availability_status = ANY($1::text[])`,
        [['on_leave', 'unavailable']]
      ),
    ]);

    const rows = slotRes.rows;
    const [classMap, subjectMap, userMap] = await Promise.all([
      fetchClassesMap(rows.map((r) => r.class_id)),
      fetchSubjectsMap(rows.map((r) => r.subject_id)),
      fetchUsersMap([
        ...rows.map((r) => r.teacher_id),
        ...rows.map((r) => r.substitute_teacher_id),
      ]),
    ]);

    const leaveSet = new Set(leaveRes.rows.map((r) => r.user_id));

    const enriched = rows.map((r) => {
      const s = mapTimetable(r, { classMap, subjectMap, userMap });
      const isTeacherAbsent = leaveSet.has(r.teacher_id);
      return {
        ...s,
        isTeacherAbsent,
        requiresSubstitute: isTeacherAbsent && !s.isSubstituteAssigned,
      };
    });

    res.json({ success: true, count: enriched.length, slots: enriched });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Assign substitute teacher for a lecture slot
// @route   POST /api/coordinator/assign-substitute
// @access  Coordinator, Admin
const assignSubstitute = async (req, res) => {
  try {
    const { slotId, substituteTeacherId, remarks } = req.body;

    const { rows: slotRows } = await query('SELECT * FROM timetables WHERE id = $1 LIMIT 1', [
      slotId,
    ]);
    if (slotRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Timetable slot not found.' });
    }

    const { rows: subUserRows } = await query(
      'SELECT id, name, email FROM users WHERE id = $1 LIMIT 1',
      [substituteTeacherId]
    );
    const substituteUser = subUserRows[0];
    if (!substituteUser) {
      return res.status(404).json({ success: false, message: 'Substitute teacher not found.' });
    }

    const finalRemarks = remarks || `Substitute assigned by Academic Coordinator (${req.user.name})`;
    const { rows: updatedRows } = await query(
      `UPDATE timetables SET
        is_substitute_assigned = TRUE,
        substitute_teacher_id = $1,
        substitute_date = NOW(),
        substitute_remarks = $2,
        updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [substituteTeacherId, finalRemarks, slotId]
    );

    const row = updatedRows[0];
    const [classMap, subjectMap, userMap] = await Promise.all([
      fetchClassesMap([row.class_id]),
      fetchSubjectsMap([row.subject_id]),
      fetchUsersMap([row.teacher_id, row.substitute_teacher_id]),
    ]);
    const slot = mapTimetable(row, { classMap, subjectMap, userMap });

    await createNotification({
      recipientId: substituteTeacherId,
      senderId: req.user._id,
      type: 'substitute_assigned',
      title: `Substitute Teaching Assignment: ${slot.subject?.code}`,
      message: `You have been allocated as substitute for ${slot.subject?.name} (${slot.classId?.code}) on ${slot.dayOfWeek} at ${slot.timeSlot}.`,
      data: { slotId: slot._id },
    });

    res.json({
      success: true,
      message: `Substitute ${substituteUser.name} assigned successfully.`,
      slot,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Publish institution announcement
// @route   POST /api/coordinator/announcement
// @access  Coordinator, Admin
const publishAnnouncement = async (req, res) => {
  try {
    const { title, message, targetRole } = req.body;
    const params = [];
    let sql = 'SELECT id FROM users WHERE is_active = TRUE';
    if (targetRole && targetRole !== 'all') {
      params.push(targetRole);
      sql += ` AND role = $${params.length}`;
    }

    const { rows: targetUsers } = await query(sql, params);

    for (const u of targetUsers) {
      await createNotification({
        recipientId: u.id,
        senderId: req.user._id,
        type: 'schedule_change',
        title: `Academic Notice: ${title}`,
        message,
        channel: 'in_app',
      });
    }

    res.json({
      success: true,
      message: `Announcement broadcast to ${targetUsers.length} users.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getFacultyAvailability,
  updateMyAvailability,
  getTimetable,
  assignSubstitute,
  publishAnnouncement,
};
