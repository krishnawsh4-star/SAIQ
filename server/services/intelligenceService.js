const { query } = require('../config/pg');
const {
  mapAttendanceRecord,
  mapSystemSettings,
  fetchSubjectsMap,
  fetchSessionsMap,
  fetchUsersMap,
  mapResource,
} = require('./pgHelpers');

/**
 * Fetch or generate system settings with fallbacks
 */
const getSystemSettings = async () => {
  const { rows } = await query('SELECT * FROM system_settings LIMIT 1');
  if (rows.length > 0) {
    return mapSystemSettings(rows[0]);
  }

  const defaultThresholds = {
    minimumRequired: 75,
    warningLevel: 65,
    criticalLevel: 55,
    distinctionLevel: 85,
  };
  const defaultLeavePolicy = {
    approvedLeaveTreatment: 'excused_neutral',
    requireDoctorNoteAboveDays: 2,
    maxAllowedLeavesPerSemester: 12,
  };

  const { rows: inserted } = await query(
    `INSERT INTO system_settings (attendance_thresholds, leave_policy)
     VALUES ($1::jsonb, $2::jsonb)
     RETURNING *`,
    [JSON.stringify(defaultThresholds), JSON.stringify(defaultLeavePolicy)]
  );
  return mapSystemSettings(inserted[0]);
};

/**
 * Calculate attendance metrics respecting institutional leave policy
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
      presentCount++;
    } else if (r.status === 'absent') {
      absentCount++;
    } else if (r.status === 'excused_leave') {
      excusedLeaveCount++;
      if (treatment === 'excused_counted') {
        presentCount++;
      } else if (treatment === 'excused_exempt') {
        totalConducted--;
      }
    }
  });

  const percentage =
    totalConducted > 0 ? parseFloat(((presentCount / totalConducted) * 100).toFixed(1)) : 100.0;

  const minThreshold = settings.attendanceThresholds?.minimumRequired || 75;
  const criticalThreshold = settings.attendanceThresholds?.criticalLevel || 55;
  const distinctionThreshold = settings.attendanceThresholds?.distinctionLevel || 85;

  const T = minThreshold / 100;
  let classesNeededToRecover = 0;
  let safeSkipsRemaining = 0;

  if (percentage < minThreshold) {
    const needed = (T * totalConducted - presentCount) / (1 - T);
    classesNeededToRecover = Math.max(0, Math.ceil(needed));
  } else {
    const allowed = (presentCount - T * totalConducted) / T;
    safeSkipsRemaining = Math.max(0, Math.floor(allowed));
  }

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
  const { rows } = await query(
    'SELECT * FROM attendance_records WHERE student_id = $1 ORDER BY date DESC',
    [studentId]
  );

  const subjectMap = await fetchSubjectsMap(rows.map((r) => r.subject_id));
  const records = rows.map((r) => mapAttendanceRecord(r, { subjectMap }));

  const recordsBySubject = {};
  records.forEach((rec) => {
    if (!rec.subject || !rec.subject._id) return;
    const sId = rec.subject._id.toString();
    if (!recordsBySubject[sId]) {
      recordsBySubject[sId] = {
        subject: rec.subject,
        records: [],
      };
    }
    recordsBySubject[sId].records.push(rec);
  });

  const subjectBreakdown = Object.values(recordsBySubject).map((group) =>
    calculateStudentSubjectMetrics(group.records, settings, group.subject)
  );

  const totalConductedInstitution = subjectBreakdown.reduce((acc, s) => acc + s.totalConducted, 0);
  const totalPresentInstitution = subjectBreakdown.reduce((acc, s) => acc + s.presentCount, 0);
  const totalAbsentInstitution = subjectBreakdown.reduce((acc, s) => acc + s.absentCount, 0);
  const totalLeavesInstitution = subjectBreakdown.reduce((acc, s) => acc + s.excusedLeaveCount, 0);

  const overallPercentage =
    totalConductedInstitution > 0
      ? parseFloat(((totalPresentInstitution / totalConductedInstitution) * 100).toFixed(1))
      : 100.0;

  const minThreshold = settings.attendanceThresholds?.minimumRequired || 75;
  const isBelowThreshold = overallPercentage < minThreshold;
  const subjectsBelowThreshold = subjectBreakdown.filter((s) => s.percentage < minThreshold);

  return {
    overallPercentage,
    totalConducted: totalConductedInstitution,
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
 */
const simulateWhatIfScenario = async (studentId, subjectId, attendNextN = 0, missNextM = 0) => {
  const settings = await getSystemSettings();
  const params = [studentId];
  let sql = 'SELECT status FROM attendance_records WHERE student_id = $1';

  if (subjectId && subjectId !== 'overall') {
    params.push(subjectId);
    sql += ` AND subject_id = $${params.length}`;
  }

  const { rows: records } = await query(sql, params);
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

  const currentPercentage =
    totalConducted > 0 ? parseFloat(((presentCount / totalConducted) * 100).toFixed(1)) : 100.0;

  const simTotal = totalConducted + Number(attendNextN) + Number(missNextM);
  const simPresent = presentCount + Number(attendNextN);
  const simulatedPercentage =
    simTotal > 0 ? parseFloat(((simPresent / simTotal) * 100).toFixed(1)) : 100.0;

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
 * Absence Recovery Engine
 */
const getAbsenceRecoveryKit = async (studentId) => {
  const { rows: missedRows } = await query(
    `SELECT * FROM attendance_records
     WHERE student_id = $1 AND status = ANY($2::text[])
     ORDER BY date DESC
     LIMIT 20`,
    [studentId, ['absent', 'excused_leave']]
  );

  const [subjectMap, sessionMap] = await Promise.all([
    fetchSubjectsMap(missedRows.map((r) => r.subject_id)),
    fetchSessionsMap(missedRows.map((r) => r.session_id)),
  ]);

  const missedRecords = missedRows.map((r) =>
    mapAttendanceRecord(r, { subjectMap, sessionMap })
  );

  const subjectIds = [...new Set(missedRows.map((r) => r.subject_id).filter(Boolean))];
  let resourcesBySubject = new Map();

  if (subjectIds.length > 0) {
    const { rows: resRows } = await query(
      `SELECT * FROM resources WHERE subject_id = ANY($1::text[]) ORDER BY class_session_date DESC`,
      [subjectIds]
    );
    const uploaderMap = await fetchUsersMap(resRows.map((r) => r.uploaded_by_id));
    for (const raw of resRows) {
      const mapped = mapResource(raw, { userMap: uploaderMap });
      if (!resourcesBySubject.has(raw.subject_id)) {
        resourcesBySubject.set(raw.subject_id, []);
      }
      const list = resourcesBySubject.get(raw.subject_id);
      if (list.length < 3) list.push(mapped);
    }
  }

  return missedRecords.map((rec) => {
    const resources = rec.subject?._id ? resourcesBySubject.get(rec.subject._id) || [] : [];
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
  });
};

module.exports = {
  getSystemSettings,
  calculateStudentSubjectMetrics,
  getStudentAttendanceIntelligence,
  simulateWhatIfScenario,
  getAbsenceRecoveryKit,
};
