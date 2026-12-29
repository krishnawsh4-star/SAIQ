const Feedback = require('../models/Feedback');

// @desc    Submit feedback / grievance
// @route   POST /api/feedback
// @access  Student
const submitFeedback = async (req, res) => {
  try {
    const { category, subject, description, relatedSubjectId } = req.body;

    if (!subject || !description) {
      return res.status(400).json({ success: false, message: 'Subject and description are required.' });
    }

    const ticketId = 'FB-' + Math.floor(10000 + Math.random() * 90000);

    const feedback = await Feedback.create({
      ticketId,
      submittedBy: req.user._id,
      category: category || 'attendance_discrepancy',
      subject,
      description,
      relatedSubjectId: relatedSubjectId || null,
      status: 'submitted',
    });

    res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully. Ticket ID generated.',
      feedback,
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
    const tickets = await Feedback.find({ submittedBy: req.user._id })
      .populate('relatedSubjectId', 'name code')
      .populate('respondedBy', 'name role')
      .sort({ createdAt: -1 });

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
    const query = {};
    if (status) query.status = status;
    if (category) query.category = category;

    const tickets = await Feedback.find(query)
      .populate('submittedBy', 'name email role')
      .populate('relatedSubjectId', 'name code')
      .populate('respondedBy', 'name role')
      .sort({ createdAt: -1 });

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

    const ticket = await Feedback.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found.' });
    }

    if (status) ticket.status = status;
    if (officialResponse) ticket.officialResponse = officialResponse;
    ticket.respondedBy = req.user._id;
    ticket.respondedAt = new Date();
    await ticket.save();

    res.json({
      success: true,
      message: 'Feedback ticket updated successfully.',
      ticket,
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
