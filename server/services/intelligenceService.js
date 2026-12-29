const AttendanceRecord = require('../models/AttendanceRecord');
const SystemSettings = require('../models/SystemSettings');
const Subject = require('../models/Subject');
const Resource = require('../models/Resource');

/**
 * Fetch or generate system settings with fallbacks
 */
const getSystemSettings = async () => {
  let settings = await SystemSettings.findOne();
  if (!settings) {
    settings = await SystemSettings.create({
      attendanceThresholds: {
        minimumRequired: 75,
        warningLevel: 65,
        criticalLevel: 55,
        distinctionLevel: 85,
      },
      leavePolicy: {
        approvedLeaveTreatment: 'excused_neutral',
      },
    });
  }
  return settings;
};

/**
 * Calculate attendance metrics respecting institutional leave policy (Correction #5)
 */
const calculateStudentSubjectMetrics = (records, settings, subjectObj) => {
  const treatment = settings.leavePolicy?.approvedLeaveTreatment || 'excused_neutral';
  
  let totalConducted = records.length;
  let presentCount = 0;
  let absentCount = 0;
  let lateCount = 0;
  let excusedLeaveCount = 0;

  records.forEach((r) => {
    if (r.status === 'present') {
      presentCount++;
    } else if (r.status === 'late') {
      lateCount++;
      presentCount++; // Typically late counts as attended
    } else if (r.status === 'absent') {
      absentCount++;
    } else if (r.status === 'excused_leave') {
      excusedLeaveCount++;
      if (treatment === 'excused_counted') {
        presentCount++;
      } else if (treatment === 'excused_exempt') {
        // Excluded from total conducted
        totalConducted--;
      }
      // if 'excused_neutral', it remains in totalConducted but doesn't increment presentCount
    }
  });

  const percentage = totalConducted > 0 
    ? parseFloat(((presentCount / totalConducted) * 100).toFixed(1)) 
    : 100.0;

  const minThreshold = settings.attendanceThresholds?.minimumRequired || 75;
  const warningThreshold = settings.attendanceThresholds?.warningLevel || 65;
  const criticalThreshold = settings.attendanceThresholds?.criticalLevel || 55;
  const distinctionThreshold = settings.attendanceThresholds?.distinctionLevel || 85;

  // Exact formulas for recovery and safe skips
  // threshold T as decimal (e.g. 0.75)
  const T = minThreshold / 100;
  let classesNeededToRecover = 0;
  let safeSkipsRemaining = 0;

  if (percentage < minThreshold) {
    // How many consecutive classes must be attended to bring (present + x)/(total + x) >= T
    // present + x >= T*total + T*x  =>  x*(1 - T) >= T*total - present
    // x = ceil((T*total - present) / (1 - T))
    const needed = (T * totalConducted - presentCount) / (1 - T);
    classesNeededToRecover = Math.max(0, Math.ceil(needed));
  } else {
    // How many classes can be missed: (present) / (total + y) >= T  =>  present >= T*total + T*y
    // y = floor((present - T*total) / T)
    const allowed = (presentCount - T * totalConducted) / T;
    safeSkipsRemaining = Math.max(0, Math.floor(allowed));
  }

  // Determine Risk Category based on configurable settings
  let riskStatus = 'safe';
  let riskLabel = 'Satisfactory';
  let riskColor = '#496653';

  if (percentage >= distinctionThreshold) {
    riskStatus = 'exemplary';
    riskLabel = 'Exemplary Attendance';
    riskColor = '#344E3D';
  } else if (percentage < criticalThreshold) {
    riskStatus = 'critical';
    riskLabel = 'Critical Shortage';
    riskColor = '#A43E32';
  } else if (percentage < minThreshold) {
    riskStatus = 'at_risk';
    riskLabel = 'Below Minimum Threshold';
    riskColor = '#B87B28';
  } else if (percentage <= minThreshold + 5) {
    riskStatus = 'borderline';
    riskLabel = 'Borderline Threshold';
    riskColor = '#8B967A';
  }

  // Recent 5-session trend
  const sortedRecent = [...records]
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(-5)
    .map((r) => ({
      date: r.date,
      status: r.status,
    }));

  return {
    subjectId: subjectObj._id,
    subjectName: subjectObj.name,
    subjectCode: subjectObj.code,
    credits: subjectObj.credits || 4,
    totalConducted,
    presentCount,
    absentCount,
    lateCount,
    excusedLeaveCount,
    percentage,
    minThreshold,
    classesNeededToRecover,
    safeSkipsRemaining,
    riskStatus,
    riskLabel,
    riskColor,
    recentHistory: sortedRecent,
  };
};

/**
 * Get comprehensive student attendance intelligence report
 */
const getStudentAttendanceIntelligence = async (studentId) => {
  const settings = await getSystemSettings();
  const records = await AttendanceRecord.find({ student: studentId })
    .populate('subject', 'name code credits')
    .sort({ date: -1 });

  // Group by subject
  const recordsBySubject = {};
  records.forEach((rec) => {
    if (!rec.subject) return;
    const sId = rec.subject._id.toString();
    if (!recordsBySubject[sId]) {
      recordsBySubject[sId] = {
        subject: rec.subject,
        records: [],
      };
    }
    recordsBySubject[sId].records.push(rec);
  });

  const subjectBreakdown = Object.values(recordsBySubject).map((group) => {
    return calculateStudentSubjectMetrics(group.records, settings, group.subject);
  });

  // Calculate overall metrics
  const totalConductedInstituion = subjectBreakdown.reduce((acc, s) => acc + s.totalConducted, 0);
  const totalPresentInstitution = subjectBreakdown.reduce((acc, s) => acc + s.presentCount, 0);
  const totalAbsentInstitution = subjectBreakdown.reduce((acc, s) => acc + s.absentCount, 0);
  const totalLeavesInstitution = subjectBreakdown.reduce((acc, s) => acc + s.excusedLeaveCount, 0);

  const overallPercentage = totalConductedInstituion > 0
    ? parseFloat(((totalPresentInstitution / totalConductedInstituion) * 100).toFixed(1))
    : 100.0;

  const minThreshold = settings.attendanceThresholds?.minimumRequired || 75;
  const isBelowThreshold = overallPercentage < minThreshold;
  const subjectsBelowThreshold = subjectBreakdown.filter((s) => s.percentage < minThreshold);

  return {
    overallPercentage,
    totalConducted: totalConductedInstituion,
    totalPresent: totalPresentInstitution,
    totalAbsent: totalAbsentInstitution,
    totalLeaves: totalLeavesInstitution,
    minimumRequiredThreshold: minThreshold,
    isBelowThreshold,
    subjectsCount: subjectBreakdown.length,
    shortageSubjectsCount: subjectsBelowThreshold.length,
    subjectBreakdown,
    institutionalPolicy: {
      approvedLeaveTreatment: settings.leavePolicy?.approvedLeaveTreatment,
      examEligibilityEnforced: settings.examEligibilityPolicy?.enforced,
      examEligibilityNotice: settings.examEligibilityPolicy?.officialNotice,
    },
  };
};

/**
 * Dynamic "What-If" Attendance Calculator
 * Calculates future projection based on student's actual subject stats
 */
const simulateWhatIfScenario = async (studentId, subjectId, attendNextN = 0, missNextM = 0) => {
  const settings = await getSystemSettings();
  const query = { student: studentId };
  if (subjectId && subjectId !== 'overall') {
    query.subject = subjectId;
  }

  const records = await AttendanceRecord.find(query);
  const treatment = settings.leavePolicy?.approvedLeaveTreatment || 'excused_neutral';

  let totalConducted = records.length;
  let presentCount = 0;

  records.forEach((r) => {
    if (r.status === 'present' || r.status === 'late') {
      presentCount++;
    } else if (r.status === 'excused_leave' && treatment === 'excused_counted') {
      presentCount++;
    } else if (r.status === 'excused_leave' && treatment === 'excused_exempt') {
      totalConducted--;
    }
  });

  const currentPercentage = totalConducted > 0 
    ? parseFloat(((presentCount / totalConducted) * 100).toFixed(1)) 
    : 100.0;

  // Simulation: Add attendNextN and missNextM
  const simTotal = totalConducted + Number(attendNextN) + Number(missNextM);
  const simPresent = presentCount + Number(attendNextN);
  const simulatedPercentage = simTotal > 0 
    ? parseFloat(((simPresent / simTotal) * 100).toFixed(1)) 
    : 100.0;

  const minThreshold = settings.attendanceThresholds?.minimumRequired || 75;

  return {
    current: {
      totalConducted,
      presentCount,
      percentage: currentPercentage,
    },
    simulated: {
      addedAttend: Number(attendNextN),
      addedMiss: Number(missNextM),
      projectedTotal: simTotal,
      projectedPresent: simPresent,
      projectedPercentage: simulatedPercentage,
      meetsThreshold: simulatedPercentage >= minThreshold,
      percentageChange: parseFloat((simulatedPercentage - currentPercentage).toFixed(1)),
    },
    threshold: minThreshold,
  };
};

/**
 * Absence Recovery Engine:
 * Finds missed lectures for a student and associates study resources uploaded around that class date
 */
const getAbsenceRecoveryKit = async (studentId) => {
  const missedRecords = await AttendanceRecord.find({
    student: studentId,
    status: { $in: ['absent', 'excused_leave'] },
  })
    .populate('subject', 'name code')
    .populate('session', 'lectureTopic room date')
    .sort({ date: -1 })
    .limit(20);

  const recoveryItems = await Promise.all(
    missedRecords.map(async (rec) => {
      // Find resources uploaded for this subject
      const resources = await Resource.find({
        subject: rec.subject?._id,
      })
        .populate('uploadedBy', 'name')
        .limit(3);

      return {
        recordId: rec._id,
        date: rec.date,
        subject: rec.subject ? rec.subject.name : 'Unknown Subject',
        subjectCode: rec.subject ? rec.subject.code : '',
        topic: rec.session?.lectureTopic || 'Lecture Session',
        status: rec.status,
        resources: resources.map((res) => ({
          id: res._id,
          title: res.title,
          description: res.description,
          fileUrl: res.fileUrl,
          fileType: res.fileType,
          fileSize: res.fileSize,
          author: res.uploadedBy?.name || 'Faculty',
        })),
      };
    })
  );

  return recoveryItems;
};

module.exports = {
  getSystemSettings,
  calculateStudentSubjectMetrics,
  getStudentAttendanceIntelligence,
  simulateWhatIfScenario,
  getAbsenceRecoveryKit,
};
