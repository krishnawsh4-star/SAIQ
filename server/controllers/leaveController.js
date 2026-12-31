const { query } = require('../config/pg');
const {
  mapLeaveApplication,
  fetchUsersMap,
  fetchClassesMap,
} = require('../services/pgHelpers');
const { createNotification } = require('../services/notificationService');

// @desc    Submit leave application
// @route   POST /api/leaves/apply
// @access  Student
const applyLeave = async (req, res) => {
  try {
    const { startDate, endDate, totalDays, reasonCategory, reasonDetails, documentUrl } = req.body;

    if (!startDate || !endDate || !reasonDetails) {
      return res.status(400).json({
        success: false,
        message: 'Start date, end date, and reason details are required.',
      });
    }

    const { rows } = await query(
      `INSERT INTO leave_applications (
        student_id, start_date, end_date, total_days, reason_category,
        reason_details, document_url, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,'pending')
      RETURNING *`,
      [
        req.user._id,
        new Date(startDate),
        new Date(endDate),
        Math.max(1, Number(totalDays) || 1),
        reasonCategory || 'medical',
        reasonDetails,
        documentUrl || '',
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Leave application submitted successfully for faculty review.',
      application: mapLeaveApplication(rows[0]),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get current student's leave applications
// @route   GET /api/leaves/my
// @access  Student
const getMyLeaves = async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM leave_applications WHERE student_id = $1 ORDER BY created_at DESC',
      [req.user._id]
    );

    const reviewerMap = await fetchUsersMap(rows.map((r) => r.reviewed_by_id));
    const leaves = rows.map((r) => mapLeaveApplication(r, { reviewerMap }));

    res.json({ success: true, count: leaves.length, leaves });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all leave applications (for Teacher or Admin review)
// @route   GET /api/leaves
// @access  Teacher, Admin
const getAllLeaves = async (req, res) => {
  try {
    const { status } = req.query;
    const params = [];
    let sql = 'SELECT * FROM leave_applications';
    if (status) {
      params.push(status);
      sql += ' WHERE status = $1';
    }
    sql += ' ORDER BY created_at DESC';

    const { rows } = await query(sql, params);
    const studentIds = [...new Set(rows.map((r) => r.student_id).filter(Boolean))];
    const [usersMap, profRes] = await Promise.all([
      fetchUsersMap([...studentIds, ...rows.map((r) => r.reviewed_by_id)]),
      studentIds.length
        ? query(
            'SELECT user_id, roll_number, class_id FROM student_profiles WHERE user_id = ANY($1::text[])',
            [studentIds]
          )
        : Promise.resolve({ rows: [] }),
    ]);
    const classMap = await fetchClassesMap(profRes.rows.map((p) => p.class_id));
    const profMap = new Map(profRes.rows.map((p) => [p.user_id, p]));

    const enhanced = rows.map((r) => {
      const mapped = mapLeaveApplication(r, { studentMap: usersMap, reviewerMap: usersMap });
      const prof = profMap.get(r.student_id);
      return {
        ...mapped,
        studentRollNumber: prof?.roll_number || 'N/A',
        studentClass: (prof && classMap.get(prof.class_id)?.code) || 'N/A',
      };
    });

    res.json({ success: true, count: enhanced.length, leaves: enhanced });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Review/Approve/Reject leave application
// @route   PUT /api/leaves/:id/review
// @access  Teacher, Admin
const reviewLeave = async (req, res) => {
  try {
    const { status, reviewRemarks } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected.' });
    }

    const { rows: existingRows } = await query(
      'SELECT * FROM leave_applications WHERE id = $1 LIMIT 1',
      [req.params.id]
    );
    const current = existingRows[0];
    if (!current) {
      return res.status(404).json({ success: false, message: 'Leave application not found.' });
    }

    const { rows } = await query(
      `UPDATE leave_applications SET
        status = $1,
        review_remarks = $2,
        reviewed_by_id = $3,
        reviewed_at = NOW(),
        updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [status, reviewRemarks || '', req.user._id, current.id]
    );

    const studentMap = await fetchUsersMap([current.student_id]);
    const application = mapLeaveApplication(rows[0], { studentMap });

    // Approved leave does NOT automatically become 'present'.
    if (status === 'approved') {
      const remark = `Excused Leave approved by ${req.user.name}: ${reviewRemarks || 'Official Leave Application'}`;
      await query(
        `UPDATE attendance_records
         SET status = 'excused_leave', remarks = $1, updated_at = NOW()
         WHERE student_id = $2
           AND date >= $3
           AND date <= $4
           AND status = 'absent'`,
        [remark, current.student_id, current.start_date, current.end_date]
      );
    }

    await createNotification({
      recipientId: current.student_id,
      senderId: req.user._id,
      type: 'leave_update',
      title: `Leave Application ${status === 'approved' ? 'Approved' : 'Declined'}`,
      message: `Your leave request for ${new Date(application.startDate).toLocaleDateString()} to ${new Date(application.endDate).toLocaleDateString()} has been ${status}. Remarks: ${reviewRemarks || 'None'}`,
      data: { leaveId: application._id, status },
    });

    res.json({
      success: true,
      message: `Leave application successfully marked as ${status}.`,
      application,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  applyLeave,
  getMyLeaves,
  getAllLeaves,
  reviewLeave,
};
