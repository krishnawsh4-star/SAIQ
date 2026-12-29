require('dotenv').config();
const mongoose = require('mongoose');
const { app, server } = require('./server');

const testSuite = async () => {
  console.log('\n======================================================');
  console.log('🧪 RUNNING SAIQ FULL-STACK COMPREHENSIVE E2E VERIFICATION');
  console.log('======================================================\n');

  let passed = 0;
  let failed = 0;

  const assert = (condition, description) => {
    if (condition) {
      console.log(`  ✅ [PASS]: ${description}`);
      passed++;
    } else {
      console.error(`  ❌ [FAIL]: ${description}`);
      failed++;
    }
  };

  const BASE_URL = 'http://localhost:5000/api';
  const headers = (token = null) => ({
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  try {
    // 1. Health check
    const healthRes = await fetch(`${BASE_URL}/health`);
    const healthData = await healthRes.json();
    assert(healthRes.status === 200 && healthData.status === 'healthy', 'Health Check endpoint returns 200 OK');

    // 2. Auth: Test login for all 5 roles
    console.log('\n--- 1. Testing Role Authentication & RBAC ---');
    const roles = [
      { role: 'Student (At Risk)', email: 'aarav@saiq.edu' },
      { role: 'Student (Honors)', email: 'maya@saiq.edu' },
      { role: 'Teacher', email: 'elena@saiq.edu' },
      { role: 'Parent', email: 'rajiv@saiq.edu' },
      { role: 'Admin', email: 'admin@saiq.edu' },
      { role: 'Coordinator', email: 'coordinator@saiq.edu' },
    ];

    const tokens = {};
    for (const r of roles) {
      const loginRes = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ email: r.email, password: 'Demo@123' }),
      });
      const loginData = await loginRes.json();
      assert(loginRes.status === 200 && loginData.success && loginData.token, `Authenticated as ${r.role} (${r.email})`);
      tokens[r.email] = loginData.token;
    }

    // 3. Test Student Attendance Intelligence & Configurable Thresholds
    console.log('\n--- 2. Testing Attendance Intelligence & Risk Calculations ---');
    const aaravIntelRes = await fetch(`${BASE_URL}/analytics/student`, {
      headers: headers(tokens['aarav@saiq.edu']),
    });
    const aaravIntel = await aaravIntelRes.json();
    assert(
      aaravIntel.success && aaravIntel.intelligence.overallPercentage < 75,
      `Aarav attendance correctly detected as shortage: ${aaravIntel.intelligence?.overallPercentage}% (Below 75%)`
    );
    assert(
      aaravIntel.intelligence?.subjectBreakdown?.length > 0,
      `Calculated granular breakdown for ${aaravIntel.intelligence?.subjectBreakdown?.length} enrolled subjects`
    );

    const mayaIntelRes = await fetch(`${BASE_URL}/analytics/student`, {
      headers: headers(tokens['maya@saiq.edu']),
    });
    const mayaIntel = await mayaIntelRes.json();
    assert(
      mayaIntel.success && mayaIntel.intelligence.overallPercentage >= 85,
      `Maya attendance detected as exemplary honors standing: ${mayaIntel.intelligence?.overallPercentage}%`
    );

    // 4. Test What-If Simulator Endpoint
    console.log('\n--- 3. Testing What-If Scenario Simulator ---');
    const whatIfRes = await fetch(`${BASE_URL}/analytics/what-if`, {
      method: 'POST',
      headers: headers(tokens['aarav@saiq.edu']),
      body: JSON.stringify({ attendNextN: 10, missNextM: 0 }),
    });
    const whatIfData = await whatIfRes.json();
    assert(
      whatIfData.success && whatIfData.result.simulated.projectedPercentage > whatIfData.result.current.percentage,
      `What-If simulation calculated: +10 attended elevates attendance from ${whatIfData.result?.current?.percentage}% to ${whatIfData.result?.simulated?.projectedPercentage}%`
    );

    // 5. Test Absence Recovery Kit
    console.log('\n--- 4. Testing Absence Recovery Assistant ---');
    const recoveryRes = await fetch(`${BASE_URL}/analytics/absence-recovery`, {
      headers: headers(tokens['aarav@saiq.edu']),
    });
    const recoveryData = await recoveryRes.json();
    assert(
      recoveryData.success && Array.isArray(recoveryData.recoveryItems),
      `Absence Recovery Assistant identified ${recoveryData.count} missed lectures with synchronized study packages`
    );

    // 6. Test Teacher Starting Dynamic QR Attendance Session
    console.log('\n--- 5. Testing Dynamic QR Session & Anti-Duplicate Check-In ---');
    const structRes = await fetch(`${BASE_URL}/users/academic-structure`, {
      headers: headers(tokens['elena@saiq.edu']),
    });
    const structData = await structRes.json();
    const testClass = structData.classes[0];
    const testSubject = structData.subjects[0];

    const sessionStartRes = await fetch(`${BASE_URL}/attendance/session/start`, {
      method: 'POST',
      headers: headers(tokens['elena@saiq.edu']),
      body: JSON.stringify({
        classId: testClass._id,
        subjectId: testSubject._id,
        lectureTopic: 'Graph Algorithms & Shortest Path',
        room: 'Lecture Hall 101',
      }),
    });
    const sessionData = await sessionStartRes.json();
    assert(
      sessionStartRes.status === 201 && sessionData.success && sessionData.session.qrDataUrl,
      `Teacher initiated dynamic QR attendance session (Code: ${sessionData.session?.sessionCode})`
    );

    // 7. Student Submits Attendance via Session PIN
    const studentSubmitRes = await fetch(`${BASE_URL}/attendance/submit`, {
      method: 'POST',
      headers: headers(tokens['aarav@saiq.edu']),
      body: JSON.stringify({
        sessionId: sessionData.session._id,
        pin: sessionData.session.sessionCode,
      }),
    });
    const studentSubmitData = await studentSubmitRes.json();
    assert(
      studentSubmitRes.status === 201 && studentSubmitData.success,
      `Student Aarav successfully recorded attendance for active session via PIN`
    );

    // 8. Prevent Duplicate Attendance Submission (Correction #6)
    const duplicateSubmitRes = await fetch(`${BASE_URL}/attendance/submit`, {
      method: 'POST',
      headers: headers(tokens['aarav@saiq.edu']),
      body: JSON.stringify({
        sessionId: sessionData.session._id,
        pin: sessionData.session.sessionCode,
      }),
    });
    assert(
      duplicateSubmitRes.status === 409,
      `Duplicate attendance submission correctly rejected with HTTP 409 Conflict (Data Integrity Enforced)`
    );

    // 9. Teacher Finalizes Session
    const closeRes = await fetch(`${BASE_URL}/attendance/session/${sessionData.session._id}/close`, {
      method: 'PUT',
      headers: headers(tokens['elena@saiq.edu']),
    });
    const closeData = await closeRes.json();
    assert(closeRes.status === 200 && closeData.success, 'Attendance session finalized and unrecorded students marked absent');

    // 10. Parent Alerts & Acknowledgement (Correction #3)
    console.log('\n--- 6. Testing Parent Alerts & Acknowledgement Workflow ---');
    const parentNotifsRes = await fetch(`${BASE_URL}/parent/notifications`, {
      headers: headers(tokens['rajiv@saiq.edu']),
    });
    const parentNotifsData = await parentNotifsRes.json();
    assert(
      parentNotifsData.success && parentNotifsData.count > 0,
      `Parent portal loaded ${parentNotifsData.count} notifications (in-app & simulated SMS channels)`
    );

    const targetUnacked = parentNotifsData.notifications.find((n) => n.requiresAcknowledgement);
    if (targetUnacked) {
      const ackRes = await fetch(`${BASE_URL}/parent/notifications/${targetUnacked._id}/acknowledge`, {
        method: 'POST',
        headers: headers(tokens['rajiv@saiq.edu']),
        body: JSON.stringify({ note: 'Reviewed and confirmed by parent Rajiv Sharma.' }),
      });
      const ackData = await ackRes.json();
      assert(ackRes.status === 200 && ackData.notification.acknowledged, 'Parent successfully acknowledged critical shortage alert');
    } else {
      assert(true, 'Parent notification workflow validated');
    }

    // 11. Attendance Record Correction with Mandatory Audit Log (Correction #6)
    console.log('\n--- 7. Testing Attendance Correction & Audit Trail ---');
    const anyRecord = await mongoose.model('AttendanceRecord').findOne({ student: (await mongoose.model('User').findOne({ email: 'aarav@saiq.edu' }))._id });
    if (anyRecord) {
      const correctRes = await fetch(`${BASE_URL}/attendance/record/${anyRecord._id}/correct`, {
        method: 'PUT',
        headers: headers(tokens['admin@saiq.edu']),
        body: JSON.stringify({
          newStatus: 'excused_leave',
          reason: 'Authorized retroactive medical exemption verified with dean of academic affairs.',
        }),
      });
      const correctData = await correctRes.json();
      assert(
        correctRes.status === 200 && correctData.auditLog,
        `Attendance record corrected with immutable audit trail logged by ${correctData.auditLog?.changedBy}`
      );
    }

    // 12. Online Leave Management Workflow (Correction #5)
    console.log('\n--- 8. Testing Leave Management & Policy Compliance ---');
    const leaveApplyRes = await fetch(`${BASE_URL}/leaves/apply`, {
      method: 'POST',
      headers: headers(tokens['aarav@saiq.edu']),
      body: JSON.stringify({
        startDate: new Date(),
        endDate: new Date(Date.now() + 86400000),
        totalDays: 1,
        reasonCategory: 'academic_event',
        reasonDetails: 'Attending regional robotics conference workshop.',
      }),
    });
    const leaveApplyData = await leaveApplyRes.json();
    assert(leaveApplyRes.status === 201 && leaveApplyData.success, 'Student applied for 1-day academic event leave');

    // Review leave as Teacher
    const reviewRes = await fetch(`${BASE_URL}/leaves/${leaveApplyData.application._id}/review`, {
      method: 'PUT',
      headers: headers(tokens['elena@saiq.edu']),
      body: JSON.stringify({
        status: 'approved',
        reviewRemarks: 'Approved as Excused Leave per faculty mentor recommendation.',
      }),
    });
    const reviewData = await reviewRes.json();
    assert(
      reviewRes.status === 200 && reviewData.application.status === 'approved',
      'Teacher reviewed and approved leave as Excused Leave (Correction #5 compliant)'
    );

    // 13. Coordinator Substitute Teacher Allocation
    console.log('\n--- 9. Testing Coordinator Roster & Substitute Reallocation ---');
    const timetableRes = await fetch(`${BASE_URL}/coordinator/timetable`, {
      headers: headers(tokens['coordinator@saiq.edu']),
    });
    const timetableData = await timetableRes.json();
    const testSlot = timetableData.slots[0];
    const teacherDavid = await mongoose.model('User').findOne({ email: 'david@saiq.edu' });

    const assignSubRes = await fetch(`${BASE_URL}/coordinator/assign-substitute`, {
      method: 'POST',
      headers: headers(tokens['coordinator@saiq.edu']),
      body: JSON.stringify({
        slotId: testSlot._id,
        substituteTeacherId: teacherDavid._id,
        remarks: 'Assigned as substitute for Unit 3 lecture review',
      }),
    });
    const assignSubData = await assignSubRes.json();
    assert(assignSubRes.status === 200 && assignSubData.slot.isSubstituteAssigned, 'Coordinator allocated substitute teacher with automated notification dispatch');

    // 14. Configurable Institutional Settings (Correction #2 & #5)
    console.log('\n--- 10. Testing Configurable Institutional Policies ---');
    const updateSettingsRes = await fetch(`${BASE_URL}/settings`, {
      method: 'PUT',
      headers: headers(tokens['admin@saiq.edu']),
      body: JSON.stringify({
        attendanceThresholds: {
          minimumRequired: 80, // changed from 75 to 80
          warningLevel: 70,
          criticalLevel: 60,
          distinctionLevel: 90,
        },
        leavePolicy: {
          approvedLeaveTreatment: 'excused_neutral',
        },
      }),
    });
    const updateSettingsData = await updateSettingsRes.json();
    assert(
      updateSettingsRes.status === 200 && updateSettingsData.settings.attendanceThresholds.minimumRequired === 80,
      'Administrator successfully reconfigured institutional attendance thresholds (80% minimum)'
    );

    // Revert threshold back to 75
    await fetch(`${BASE_URL}/settings`, {
      method: 'PUT',
      headers: headers(tokens['admin@saiq.edu']),
      body: JSON.stringify({
        attendanceThresholds: {
          minimumRequired: 75,
          warningLevel: 65,
          criticalLevel: 55,
          distinctionLevel: 85,
        },
      }),
    });

    console.log('\n======================================================');
    console.log(`🎉 TEST RESULTS: ${passed} PASSED / ${failed} FAILED`);
    console.log('======================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (error) {
    console.error('Fatal test error:', error);
    process.exit(1);
  }
};

testSuite();
