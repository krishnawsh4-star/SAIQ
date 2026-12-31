const { query } = require('../config/pg');
const {
  mapAttendanceSession,
  mapAttendanceRecord,
  mapAuditLog,
  fetchSubjectsMap,
  fetchClassesMap,
  fetchUsersMap,
  fetchSessionsMap,
} = require('../services/pgHelpers');
const {
  rotateSessionQR,
  validateAttendanceSubmission,
  generateSessionToken,
  generateQRCodeDataURL,
} = require('../services/qrService');
const { triggerParentAbsenceOrShortageAlert } = require('../services/notificationService');

// @desc    Teacher starts an attendance session with dynamic QR
// @route   POST /api/attendance/session/start
// @access  Teacher, Admin
const createSession = async (req, res) => {
  try {
    const { classId, subjectId, lectureTopic, room } = req.body;

    if (!classId || !subjectId) {
      return res.status(400).json({ success: false, message: 'Class and Subject are required.' });
    }

    const { rows: subjectRows } = await query('SELECT * FROM subjects WHERE id = $1 LIMIT 1', [
      subjectId,
    ]);
    const subject = subjectRows[0];
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    const sessionCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const token = generateSessionToken(sessionCode);
    const expiry = new Date(Date.now() + 25 * 1000);

    const { rows: sessionRows } = await query(
      `INSERT INTO attendance_sessions (
        session_code, subject_id, class_id, teacher_id, lecture_topic,
        room, qr_secret_token, qr_expiry_timestamp, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'active')
      RETURNING *`,
      [
        sessionCode,
        subjectId,
        classId,
        req.user._id,
        lectureTopic || 'Classroom Lecture',
        room || 'Hall 101',
        token,
        expiry,
      ]
    );
    const session = mapAttendanceSession(sessionRows[0]);

    const qrPayload = JSON.stringify({
      sid: session._id,
      tok: token,
      pin: sessionCode,
      sub: subject.code,
      exp: expiry.getTime(),
    });

    const qrDataUrl = await generateQRCodeDataURL(qrPayload);

    res.status(201).json({
      success: true,
      session: {
        _id: session._id,
        sessionCode: session.sessionCode,
        subject: subject.name,
        subjectCode: subject.code,
        lectureTopic: session.lectureTopic,
        room: session.room,
        qrDataUrl,
        expiresAt: expiry,
        rotationInterval: 20,
        antiProxyDisclaimer:
          'Notice: Dynamic QR codes validate active session participation and temporal freshness. Faculty spot checks remain the definitive attendance authority.',
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get rotated QR code for active session
// @route   GET /api/attendance/session/:id/qr
// @access  Teacher, Admin
const getSessionQR = async (req, res) => {
  try {
    const rotated = await rotateSessionQR(req.params.id);
    res.json({ success: true, ...rotated });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Close active attendance session
// @route   PUT /api/attendance/session/:id/close
// @access  Teacher, Admin
const closeSession = async (req, res) => {
  try {
    const { rows: sessionRows } = await query(
      `UPDATE attendance_sessions
       SET status = 'closed', end_time = NOW(), updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [req.params.id]
    );
    if (sessionRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }
    const session = mapAttendanceSession(sessionRows[0]);

    const [enrolledRes, attendedRes, subjectRes] = await Promise.all([
      query('SELECT user_id FROM student_profiles WHERE class_id = $1', [session.classId]),
      query('SELECT student_id FROM attendance_records WHERE session_id = $1', [session._id]),
      query('SELECT name FROM subjects WHERE id = $1 LIMIT 1', [session.subject]),
    ]);

    const attendedSet = new Set(attendedRes.rows.map((r) => r.student_id));
    const subjectName = subjectRes.rows[0]?.name || 'Class';

    for (const sp of enrolledRes.rows) {
      if (!attendedSet.has(sp.user_id)) {
        await query(
          `INSERT INTO attendance_records (
            session_id, student_id, subject_id, class_id, date, status,
            verification_method, marked_at
          ) VALUES ($1,$2,$3,$4,$5,'absent','manual_roster',NOW())
          ON CONFLICT (session_id, student_id) DO NOTHING`,
          [session._id, sp.user_id, session.subject, session.classId, session.date]
        );

        triggerParentAbsenceOrShortageAlert({
          studentId: sp.user_id,
          subjectName,
          date: session.date,
          isShortage: false,
        }).catch((err) => console.error('Parent alert trigger error:', err));
      }
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`session_${session._id}`).emit('session_closed', { sessionId: session._id });
    }

    res.json({
      success: true,
      message: 'Attendance session successfully finalized and closed.',
      session,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Student submits attendance via dynamic QR or PIN
// @route   POST /api/attendance/submit
// @access  Student
const submitAttendance = async (req, res) => {
  try {
    const { sessionId, token, pin } = req.body;
    const studentUser = req.user;

    const { rows: profRows } = await query(
      'SELECT class_id, roll_number FROM student_profiles WHERE user_id = $1 LIMIT 1',
      [studentUser._id]
    );
    const profile = profRows[0];
    if (!profile) {
      return res.status(400).json({ success: false, message: 'Student profile not found.' });
    }

    const validation = await validateAttendanceSubmission(sessionId, token, pin);
    if (!validation.valid) {
      return res.status(400).json({ success: false, message: validation.message });
    }

    const session = validation.session;

    if (profile.class_id !== session.classId._id) {
      return res.status(403).json({
        success: false,
        message: 'You are not enrolled in the class for which this attendance session is active.',
      });
    }

    const { rows: existingRows } = await query(
      'SELECT id, marked_at FROM attendance_records WHERE session_id = $1 AND student_id = $2 LIMIT 1',
      [session._id, studentUser._id]
    );
    if (existingRows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Your attendance for this session has already been recorded.',
        markedAt: existingRows[0].marked_at,
      });
    }

    const method = token ? 'dynamic_qr' : 'session_pin';
    const { rows: inserted } = await query(
      `INSERT INTO attendance_records (
        session_id, student_id, subject_id, class_id, date, status,
        verification_method, marked_at
      ) VALUES ($1,$2,$3,$4,$5,'present',$6,NOW())
      RETURNING *`,
      [
        session._id,
        studentUser._id,
        session.subject._id,
        session.classId._id,
        session.date,
        method,
      ]
    );
    const record = mapAttendanceRecord(inserted[0]);

    const io = req.app.get('io');
    if (io) {
      io.to(`session_${session._id}`).emit('student_attended', {
        recordId: record._id,
        studentId: studentUser._id,
        studentName: studentUser.name,
        rollNumber: profile.roll_number,
        markedAt: record.markedAt,
        method: record.verificationMethod,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Attendance recorded successfully!',
      record: {
        id: record._id,
        subject: session.subject.name,
        subjectCode: session.subject.code,
        markedAt: record.markedAt,
        method: record.verificationMethod,
      },
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'Duplicate submission: Attendance has already been logged for this session.',
      });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Teacher manually marks/toggles roster attendance
// @route   POST /api/attendance/roster/mark
// @access  Teacher, Admin
const markRosterAttendance = async (req, res) => {
  try {
    const { sessionId, studentId, status, remarks } = req.body;

    const { rows: sessionRows } = await query(
      'SELECT * FROM attendance_sessions WHERE id = $1 LIMIT 1',
      [sessionId]
    );
    const rawSession = sessionRows[0];
    if (!rawSession) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }

    const { rows } = await query(
      `INSERT INTO attendance_records (
        session_id, student_id, subject_id, class_id, date, status,
        verification_method, remarks, marked_at
      ) VALUES ($1,$2,$3,$4,$5,$6,'manual_roster',$7,NOW())
      ON CONFLICT (session_id, student_id)
      DO UPDATE SET
        status = EXCLUDED.status,
        verification_method = 'manual_roster',
        remarks = CASE WHEN EXCLUDED.remarks <> '' THEN EXCLUDED.remarks ELSE attendance_records.remarks END,
        updated_at = NOW()
      RETURNING *`,
      [
        rawSession.id,
        studentId,
        rawSession.subject_id,
        rawSession.class_id,
        rawSession.date,
        status || 'present',
        remarks || '',
      ]
    );
    const record = mapAttendanceRecord(rows[0]);

    const io = req.app.get('io');
    if (io) {
      io.to(`session_${rawSession.id}`).emit('roster_updated', {
        studentId,
        status: record.status,
      });
    }

    res.json({ success: true, record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Admin/Teacher corrects a past attendance record with mandatory Audit Trail
// @route   PUT /api/attendance/record/:id/correct
// @access  Admin, Teacher
const correctAttendanceRecord = async (req, res) => {
  try {
    const { newStatus, reason } = req.body;

    if (!newStatus || !reason || reason.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'New status and a valid justification reason (at least 5 characters) are required for audit compliance.',
      });
    }

    const { rows: existingRows } = await query(
      'SELECT * FROM attendance_records WHERE id = $1 LIMIT 1',
      [req.params.id]
    );
    const current = existingRows[0];
    if (!current) {
      return res.status(404).json({ success: false, message: 'Attendance record not found.' });
    }

    const previousStatus = current.status;
    const remarks = `Corrected by ${req.user.name}: ${reason}`;

    const [updatedRes, auditRes] = await Promise.all([
      query(
        `UPDATE attendance_records
         SET status = $1, verification_method = 'admin_correction', remarks = $2, updated_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [newStatus, remarks, current.id]
      ),
      query(
        `INSERT INTO attendance_audit_logs (
          record_id, student_id, subject_id, date, previous_status, new_status, changed_by_id, reason
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
        RETURNING *`,
        [
          current.id,
          current.student_id,
          current.subject_id,
          current.date,
          previousStatus,
          newStatus,
          req.user._id,
          reason,
        ]
      ),
    ]);

    const [studentMap, subjectMap] = await Promise.all([
      fetchUsersMap([current.student_id]),
      fetchSubjectsMap([current.subject_id]),
    ]);

    res.json({
      success: true,
      message: 'Attendance record updated and audit trail logged.',
      record: mapAttendanceRecord(updatedRes.rows[0], { studentMap, subjectMap }),
      auditLog: mapAuditLog(auditRes.rows[0]),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get session attendees & roster
// @route   GET /api/attendance/session/:id/attendees
// @access  Teacher, Admin
const getSessionAttendees = async (req, res) => {
  try {
    const { rows: sessionRows } = await query(
      'SELECT * FROM attendance_sessions WHERE id = $1 LIMIT 1',
      [req.params.id]
    );
    const rawSession = sessionRows[0];
    if (!rawSession) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }

    const [subjectMap, classMap, studentProfRes, recRes] = await Promise.all([
      fetchSubjectsMap([rawSession.subject_id]),
      fetchClassesMap([rawSession.class_id]),
      query(
        'SELECT user_id, roll_number FROM student_profiles WHERE class_id = $1 ORDER BY roll_number ASC',
        [rawSession.class_id]
      ),
      query('SELECT * FROM attendance_records WHERE session_id = $1', [rawSession.id]),
    ]);

    const userMap = await fetchUsersMap(studentProfRes.rows.map((sp) => sp.user_id));
    const session = mapAttendanceSession(rawSession, { subjectMap, classMap });

    const recordsMap = new Map(recRes.rows.map((r) => [r.student_id, r]));

    const roster = studentProfRes.rows.map((sp) => {
      const u = userMap.get(sp.user_id);
      const rec = recordsMap.get(sp.user_id);
      return {
        studentId: sp.user_id,
        name: u?.name || 'Student',
        rollNumber: sp.roll_number,
        status: rec ? rec.status : session.status === 'active' ? 'pending' : 'absent',
        method: rec ? rec.verification_method : null,
        markedAt: rec ? rec.marked_at : null,
        recordId: rec ? rec.id : null,
      };
    });

    res.json({
      success: true,
      session,
      roster,
      summary: {
        total: roster.length,
        present: roster.filter((r) => r.status === 'present' || r.status === 'late').length,
        absent: roster.filter((r) => r.status === 'absent').length,
        pending: roster.filter((r) => r.status === 'pending').length,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get institutional audit logs for attendance corrections
// @route   GET /api/attendance/audit-logs
// @access  Admin
const getAuditLogs = async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM attendance_audit_logs ORDER BY created_at DESC LIMIT 100'
    );

    const [userMap, subjectMap] = await Promise.all([
      fetchUsersMap([
        ...rows.map((r) => r.student_id),
        ...rows.map((r) => r.changed_by_id),
      ]),
      fetchSubjectsMap(rows.map((r) => r.subject_id)),
    ]);

    const logs = rows.map((r) =>
      mapAuditLog(r, { studentMap: userMap, subjectMap, userMap })
    );
    res.json({ success: true, count: logs.length, logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get student's own attendance records history
// @route   GET /api/attendance/my-records
// @access  Student
const getMyAttendanceRecords = async (req, res) => {
  try {
    const { subjectId, startDate, endDate } = req.query;
    const conditions = ['student_id = $1'];
    const params = [req.user._id];

    if (subjectId) {
      params.push(subjectId);
      conditions.push(`subject_id = $${params.length}`);
    }
    if (startDate) {
      params.push(new Date(startDate));
      conditions.push(`date >= $${params.length}`);
    }
    if (endDate) {
      params.push(new Date(endDate));
      conditions.push(`date <= $${params.length}`);
    }

    const { rows } = await query(
      `SELECT * FROM attendance_records WHERE ${conditions.join(' AND ')} ORDER BY date DESC`,
      params
    );

    const [subjectMap, sessionMap] = await Promise.all([
      fetchSubjectsMap(rows.map((r) => r.subject_id)),
      fetchSessionsMap(rows.map((r) => r.session_id)),
    ]);

    const records = rows.map((r) => mapAttendanceRecord(r, { subjectMap, sessionMap }));
    res.json({ success: true, count: records.length, records });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createSession,
  getSessionQR,
  closeSession,
  submitAttendance,
  markRosterAttendance,
  correctAttendanceRecord,
  getSessionAttendees,
  getAuditLogs,
  getMyAttendanceRecords,
};
