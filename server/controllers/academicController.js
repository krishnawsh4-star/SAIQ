const { query } = require('../config/pg');
const {
  mapAcademicScore,
  mapSystemSettings,
  fetchSubjectsMap,
  toNum,
} = require('../services/pgHelpers');

// @desc    Get student academic scores & CGPA report
// @route   GET /api/academic/scores/:studentId?
// @access  Authenticated
const getStudentScores = async (req, res) => {
  try {
    const studentId = req.params.studentId || req.user._id;

    const { rows: settingsRows } = await query('SELECT * FROM system_settings LIMIT 1');
    const settings = mapSystemSettings(settingsRows[0]);
    const bands = settings?.gradingScale?.gradeBands?.length
      ? settings.gradingScale.gradeBands
      : [
          { grade: 'O', point: 10, minMarks: 90, maxMarks: 100 },
          { grade: 'A+', point: 9, minMarks: 80, maxMarks: 89 },
          { grade: 'A', point: 8, minMarks: 70, maxMarks: 79 },
          { grade: 'B+', point: 7, minMarks: 60, maxMarks: 69 },
          { grade: 'B', point: 6, minMarks: 50, maxMarks: 59 },
          { grade: 'C', point: 5, minMarks: 40, maxMarks: 49 },
          { grade: 'F', point: 0, minMarks: 0, maxMarks: 39 },
        ];

    const { rows: scoreRows } = await query(
      'SELECT * FROM academic_scores WHERE student_id = $1 ORDER BY semester ASC',
      [studentId]
    );
    const subjectMap = await fetchSubjectsMap(scoreRows.map((s) => s.subject_id));
    const scores = scoreRows.map((r) => mapAcademicScore(r, { subjectMap }));

    let totalCredits = 0;
    let totalGradePoints = 0;

    const formattedScores = scores.map((s) => {
      const cr = s.credits || s.subject?.credits || 4;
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
    const {
      studentId,
      subjectId,
      semester,
      internal1,
      internal2,
      assignmentScore,
      midtermMarks,
      endSemMarks,
    } = req.body;

    const i1 = Number(internal1) || 0;
    const i2 = Number(internal2) || 0;
    const assign = Number(assignmentScore) || 0;
    const mid = Number(midtermMarks) || 0;
    const end = Number(endSemMarks) || 0;
    const totalMarks = Math.min(100, i1 + i2 + assign + mid + end);

    const { rows: subjectRows } = await query('SELECT credits FROM subjects WHERE id = $1 LIMIT 1', [
      subjectId,
    ]);
    const credits = subjectRows[0] ? toNum(subjectRows[0].credits, 4) : 4;

    const { rows } = await query(
      `INSERT INTO academic_scores (
        student_id, subject_id, semester, internal1, internal2, assignment_score,
        midterm_marks, end_sem_marks, total_marks, credits
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      ON CONFLICT (student_id, subject_id, semester)
      DO UPDATE SET
        internal1 = EXCLUDED.internal1,
        internal2 = EXCLUDED.internal2,
        assignment_score = EXCLUDED.assignment_score,
        midterm_marks = EXCLUDED.midterm_marks,
        end_sem_marks = EXCLUDED.end_sem_marks,
        total_marks = EXCLUDED.total_marks,
        credits = EXCLUDED.credits,
        updated_at = NOW()
      RETURNING *`,
      [studentId, subjectId, semester || 5, i1, i2, assign, mid, end, totalMarks, credits]
    );

    res.json({ success: true, message: 'Academic score saved.', score: mapAcademicScore(rows[0]) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getStudentScores,
  saveStudentScore,
};
