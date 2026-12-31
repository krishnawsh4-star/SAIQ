const { query } = require('../config/pg');
const {
  mapFeedback,
  fetchUsersMap,
  fetchSubjectsMap,
} = require('../services/pgHelpers');

// @desc    Submit feedback / grievance
// @route   POST /api/feedback
// @access  Student
const submitFeedback = async (req, res) => {
  try {
    const { category, subject, description, relatedSubjectId } = req.body;

    if (!subject || !description) {
      return res.status(400).json({ success: false, message: 'Subject and description are required.' });
    }

    const ticketId = ('FB-' + Math.floor(10000 + Math.random() * 90000)).toUpperCase();

    const { rows } = await query(
      `INSERT INTO feedbacks (
        ticket_id, submitted_by_id, category, subject, description, related_subject_id, status
      ) VALUES ($1, $2, $3, $4, $5, $6, 'submitted')
      RETURNING *`,
      [
        ticketId,
        req.user._id,
        category || 'attendance_discrepancy',
        subject,
        description,
        relatedSubjectId || null,
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully. Ticket ID generated.',
      feedback: mapFeedback(rows[0]),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get student's own feedback tickets
// @route   GET /api/feedback/my
// @access  Student
const getMyFeedback = async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM feedbacks WHERE submitted_by_id = $1 ORDER BY created_at DESC',
      [req.user._id]
    );

    const [subjectMap, responderMap] = await Promise.all([
      fetchSubjectsMap(rows.map((r) => r.related_subject_id)),
      fetchUsersMap(rows.map((r) => r.responded_by_id)),
    ]);

    const tickets = rows.map((r) => mapFeedback(r, { subjectMap, responderMap }));
    res.json({ success: true, count: tickets.length, tickets });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all feedback tickets (Admin, Teacher, Staff)
// @route   GET /api/feedback
// @access  Admin, Teacher, Coordinator
const getAllFeedback = async (req, res) => {
  try {
    const { status, category } = req.query;
    const conditions = [];
    const params = [];

    if (status) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }
    if (category) {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await query(
      `SELECT * FROM feedbacks ${where} ORDER BY created_at DESC`,
      params
    );

    const [userMap, subjectMap] = await Promise.all([
      fetchUsersMap([
        ...rows.map((r) => r.submitted_by_id),
        ...rows.map((r) => r.responded_by_id),
      ]),
      fetchSubjectsMap(rows.map((r) => r.related_subject_id)),
    ]);

    const tickets = rows.map((r) =>
      mapFeedback(r, { userMap, subjectMap, responderMap: userMap })
    );
    res.json({ success: true, count: tickets.length, tickets });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Respond and resolve feedback ticket
// @route   PUT /api/feedback/:id/respond
// @access  Admin, Coordinator, Teacher
const respondFeedback = async (req, res) => {
  try {
    const { status, officialResponse } = req.body;

    const { rows: existingRows } = await query(
      'SELECT * FROM feedbacks WHERE id = $1 LIMIT 1',
      [req.params.id]
    );
    const current = existingRows[0];
    if (!current) {
      return res.status(404).json({ success: false, message: 'Ticket not found.' });
    }

    const { rows } = await query(
      `UPDATE feedbacks SET
        status = $1,
        official_response = $2,
        responded_by_id = $3,
        responded_at = NOW(),
        updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [
        status || current.status,
        officialResponse !== undefined && officialResponse !== ''
          ? officialResponse
          : current.official_response,
        req.user._id,
        current.id,
      ]
    );

    res.json({
      success: true,
      message: 'Feedback ticket updated successfully.',
      ticket: mapFeedback(rows[0]),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  submitFeedback,
  getMyFeedback,
  getAllFeedback,
  respondFeedback,
};
