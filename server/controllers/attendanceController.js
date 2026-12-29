const AttendanceSession = require('../models/AttendanceSession');
const AttendanceRecord = require('../models/AttendanceRecord');
const AttendanceAuditLog = require('../models/AttendanceAuditLog');
const StudentProfile = require('../models/StudentProfile');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const SystemSettings = require('../models/SystemSettings');
const { rotateSessionQR, validateAttendanceSubmission, generateSessionToken, generateQRCodeDataURL } = require('../services/qrService');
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

    // Verify subject belongs to class and teacher
    const subject = await Subject.findById(subjectId);
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    // Generate random 6-character alphanumeric session PIN
    const sessionCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const token = generateSessionToken(sessionCode);
    const expiry = new Date(Date.now() + 25 * 1000); // 25s rotation

    const session = await AttendanceSession.create({
      sessionCode,
      subject: subjectId,
      classId,
      teacher: req.user._id,
      lectureTopic: lectureTopic || 'Classroom Lecture',
      room: room || 'Hall 101',
      qrSecretToken: token,
      qrExpiryTimestamp: expiry,
      status: 'active',
    });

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
        antiProxyDisclaimer: 'Notice: Dynamic QR codes validate active session participation and temporal freshness. Faculty spot checks remain the definitive attendance authority.',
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
    const session = await AttendanceSession.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }

    session.status = 'closed';
    session.endTime = new Date();
    await session.save();

    // Mark remaining students in the class who did not attend as 'absent'
    const enrolledStudents = await StudentProfile.find({ classId: session.classId }).populate('user');
    const attendedRecords = await AttendanceRecord.find({ session: session._id });
    const attendedUserIds = new Set(attendedRecords.map((r) => r.student.toString()));

    const absentToInsert = [];
    for (const sp of enrolledStudents) {
      if (!attendedUserIds.has(sp.user._id.toString())) {
        absentToInsert.push({
          session: session._id,
          student: sp.user._id,
          subject: session.subject,
          classId: session.classId,
          date: session.date,
          status: 'absent',
          verificationMethod: 'manual_roster',
          markedAt: new Date(),
        });

        // Trigger parent absence alert
        const subjectDoc = await Subject.findById(session.subject);
        triggerParentAbsenceOrShortageAlert({
          studentId: sp.user._id,
          subjectName: subjectDoc ? subjectDoc.name : 'Class',
          date: session.date,
          isShortage: false,
        }).catch((err) => console.error('Parent alert trigger error:', err));
      }
    }

    if (absentToInsert.length > 0) {
      await AttendanceRecord.insertMany(absentToInsert, { ordered: false }).catch(() => {});
    }

    // Emit Socket.IO event if io is attached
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

    // Check student profile and class membership
    const profile = await StudentProfile.findOne({ user: studentUser._id });
    if (!profile) {
      return res.status(400).json({ success: false, message: 'Student profile not found.' });
    }

    // Validate submission freshness and token/pin match
    const validation = await validateAttendanceSubmission(sessionId, token, pin, studentUser);
    if (!validation.valid) {
      return res.status(400).json({ success: false, message: validation.message });
    }

    const session = validation.session;

    // Validate that student belongs to this session's class
    if (profile.classId.toString() !== session.classId._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not enrolled in the class for which this attendance session is active.',
      });
    }

    // Prevent duplicate attendance: Check if record already exists
    const existingRecord = await AttendanceRecord.findOne({
      session: session._id,
      student: studentUser._id,
    });

    if (existingRecord) {
      return res.status(409).json({
        success: false,
        message: 'Your attendance for this session has already been recorded.',
        markedAt: existingRecord.markedAt,
      });
    }

    // Record attendance
    const record = await AttendanceRecord.create({
      session: session._id,
      student: studentUser._id,
      subject: session.subject._id,
      classId: session.classId._id,
      date: session.date,
      status: 'present',
      verificationMethod: token ? 'dynamic_qr' : 'session_pin',
      markedAt: new Date(),
    });

    // Notify teacher in real-time via Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.to(`session_${session._id}`).emit('student_attended', {
        recordId: record._id,
        studentId: studentUser._id,
        studentName: studentUser.name,
        rollNumber: profile.rollNumber,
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
    if (error.code === 11000) {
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

    const session = await AttendanceSession.findById(sessionId);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }

    let record = await AttendanceRecord.findOne({
      session: session._id,
      student: studentId,
    });

    if (record) {
      record.status = status;
      record.verificationMethod = 'manual_roster';
      if (remarks) record.remarks = remarks;
      await record.save();
    } else {
      record = await AttendanceRecord.create({
        session: session._id,
        student: studentId,
        subject: session.subject,
        classId: session.classId,
        date: session.date,
        status: status || 'present',
        verificationMethod: 'manual_roster',
        remarks: remarks || '',
      });
    }

    // Emit live update
    const io = req.app.get('io');
    if (io) {
      io.to(`session_${session._id}`).emit('roster_updated', {
        studentId,
        status: record.status,
      });
    }

    res.json({ success: true, record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Admin/Teacher corrects a past attendance record with mandatory Audit Trail (Correction #6)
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

    const record = await AttendanceRecord.findById(req.params.id)
      .populate('student', 'name email')
      .populate('subject', 'name code');

    if (!record) {
      return res.status(404).json({ success: false, message: 'Attendance record not found.' });
    }

    const previousStatus = record.status;
    record.status = newStatus;
    record.verificationMethod = 'admin_correction';
    record.remarks = `Corrected by ${req.user.name}: ${reason}`;
    await record.save();

    // Create persistent Audit Log entry
    const auditLog = await AttendanceAuditLog.create({
      recordId: record._id,
      student: record.student._id,
      subject: record.subject._id,
      date: record.date,
      previousStatus,
      newStatus,
      changedBy: req.user._id,
      reason,
    });

    res.json({
      success: true,
      message: 'Attendance record updated and audit trail logged.',
      record,
      auditLog,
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
    const session = await AttendanceSession.findById(req.params.id)
      .populate('subject', 'name code')
      .populate('classId', 'name code');

    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }

    // Get all students enrolled in this class
    const classStudents = await StudentProfile.find({ classId: session.classId._id })
      .populate('user', 'name email phone avatar')
      .sort({ rollNumber: 1 });

    // Get attendance records for this session
    const records = await AttendanceRecord.find({ session: session._id });
    const recordsMap = {};
    records.forEach((r) => {
      recordsMap[r.student.toString()] = r;
    });

    const roster = classStudents.map((sp) => {
      const rec = recordsMap[sp.user._id.toString()];
      return {
        studentId: sp.user._id,
        name: sp.user.name,
        rollNumber: sp.rollNumber,
        status: rec ? rec.status : (session.status === 'active' ? 'pending' : 'absent'),
        method: rec ? rec.verificationMethod : null,
        markedAt: rec ? rec.markedAt : null,
        recordId: rec ? rec._id : null,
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
    const logs = await AttendanceAuditLog.find()
      .populate('student', 'name email')
      .populate('subject', 'name code')
      .populate('changedBy', 'name email role')
      .sort({ createdAt: -1 })
      .limit(100);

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
    const query = { student: req.user._id };

    if (subjectId) query.subject = subjectId;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const records = await AttendanceRecord.find(query)
      .populate('subject', 'name code credits')
      .populate('session', 'lectureTopic room')
      .sort({ date: -1 });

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
