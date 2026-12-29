const AcademicScore = require('../models/AcademicScore');
const SystemSettings = require('../models/SystemSettings');
const Subject = require('../models/Subject');
const StudentProfile = require('../models/StudentProfile');

// @desc    Get student academic scores & CGPA report
// @route   GET /api/academic/scores/:studentId?
// @access  Authenticated
const getStudentScores = async (req, res) => {
  try {
    const studentId = req.params.studentId || req.user._id;

    const settings = await SystemSettings.findOne();
    const bands = settings?.gradingScale?.gradeBands || [
      { grade: 'O', point: 10, minMarks: 90, maxMarks: 100 },
      { grade: 'A+', point: 9, minMarks: 80, maxMarks: 89 },
      { grade: 'A', point: 8, minMarks: 70, maxMarks: 79 },
      { grade: 'B+', point: 7, minMarks: 60, maxMarks: 69 },
      { grade: 'B', point: 6, minMarks: 50, maxMarks: 59 },
      { grade: 'C', point: 5, minMarks: 40, maxMarks: 49 },
      { grade: 'F', point: 0, minMarks: 0, maxMarks: 39 },
    ];

    const scores = await AcademicScore.find({ student: studentId })
      .populate('subject', 'name code credits')
      .sort({ semester: 1 });

    // Calculate dynamic SGPA and CGPA
    let totalCredits = 0;
    let totalGradePoints = 0;

    const formattedScores = scores.map((s) => {
      const cr = s.credits || s.subject?.credits || 4;
      // Match band
      const matchedBand = bands.find((b) => s.totalMarks >= b.minMarks && s.totalMarks <= b.maxMarks) || {
        grade: 'P',
        point: 5,
      };

      totalCredits += cr;
      totalGradePoints += matchedBand.point * cr;

      return {
        id: s._id,
        subjectId: s.subject?._id,
        subjectName: s.subject?.name || 'Subject',
        subjectCode: s.subject?.code || '',
        credits: cr,
        internal1: s.internal1,
        internal2: s.internal2,
        assignmentScore: s.assignmentScore,
        midtermMarks: s.midtermMarks,
        endSemMarks: s.endSemMarks,
        totalMarks: s.totalMarks,
        gradeLetter: matchedBand.grade,
        gradePoint: matchedBand.point,
        status: s.totalMarks >= 40 ? 'Passed' : 'Arrear',
      };
    });

    const calculatedCGPA = totalCredits > 0 ? parseFloat((totalGradePoints / totalCredits).toFixed(2)) : 0;

    res.json({
      success: true,
      cgpa: calculatedCGPA,
      totalCredits,
      scores: formattedScores,
      gradingScale: settings?.gradingScale,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update or insert academic score
// @route   POST /api/academic/score
// @access  Teacher, Admin
const saveStudentScore = async (req, res) => {
  try {
    const { studentId, subjectId, semester, internal1, internal2, assignmentScore, midtermMarks, endSemMarks } = req.body;

    const totalMarks = (Number(internal1) || 0) + (Number(internal2) || 0) + (Number(assignmentScore) || 0) + (Number(midtermMarks) || 0) + (Number(endSemMarks) || 0);

    const subject = await Subject.findById(subjectId);
    const credits = subject?.credits || 4;

    const score = await AcademicScore.findOneAndUpdate(
      { student: studentId, subject: subjectId, semester: semester || 5 },
      {
        internal1: Number(internal1) || 0,
        internal2: Number(internal2) || 0,
        assignmentScore: Number(assignmentScore) || 0,
        midtermMarks: Number(midtermMarks) || 0,
        endSemMarks: Number(endSemMarks) || 0,
        totalMarks: Math.min(100, totalMarks),
        credits,
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, message: 'Academic score saved.', score });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getStudentScores,
  saveStudentScore,
};
