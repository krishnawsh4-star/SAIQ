require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const SystemSettings = require('./models/SystemSettings');
const Class = require('./models/Class');
const Subject = require('./models/Subject');
const StudentProfile = require('./models/StudentProfile');
const TeacherProfile = require('./models/TeacherProfile');
const ParentStudentLink = require('./models/ParentStudentLink');
const AttendanceSession = require('./models/AttendanceSession');
const AttendanceRecord = require('./models/AttendanceRecord');
const LeaveApplication = require('./models/LeaveApplication');
const Resource = require('./models/Resource');
const Feedback = require('./models/Feedback');
const AcademicScore = require('./models/AcademicScore');
const Timetable = require('./models/Timetable');
const Notification = require('./models/Notification');
const { generateSessionToken } = require('./services/qrService');

const seedData = async () => {
  try {
    console.log('[Seeding]: Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/saiq_db');
    console.log('[Seeding]: Purging existing database collections...');

    await Promise.all([
      User.deleteMany({}),
      SystemSettings.deleteMany({}),
      Class.deleteMany({}),
      Subject.deleteMany({}),
      StudentProfile.deleteMany({}),
      TeacherProfile.deleteMany({}),
      ParentStudentLink.deleteMany({}),
      AttendanceSession.deleteMany({}),
      AttendanceRecord.deleteMany({}),
      LeaveApplication.deleteMany({}),
      Resource.deleteMany({}),
      Feedback.deleteMany({}),
      AcademicScore.deleteMany({}),
      Timetable.deleteMany({}),
      Notification.deleteMany({}),
    ]);

    console.log('[Seeding]: Creating System Settings with Configurable Policies...');
    const settings = await SystemSettings.create({
      institutionName: 'St. Jude College of Engineering & Technology',
      academicYear: '2026-2027',
      currentSemester: 'Semester 5 (Fall 2026)',
      attendanceThresholds: {
        minimumRequired: 75,
        warningLevel: 65,
        criticalLevel: 55,
        distinctionLevel: 85,
      },
      riskCategories: [
        {
          key: 'critical',
          label: 'Critical Shortage',
          minPercent: 0,
          maxPercent: 54.9,
          color: '#9C382C',
          severity: 'critical',
          suggestedAction: 'Immediate academic dean consultation required. Parent conference scheduled.',
        },
        {
          key: 'warning',
          label: 'Below Minimum Threshold',
          minPercent: 55,
          maxPercent: 74.9,
          color: '#B37424',
          severity: 'warning',
          suggestedAction: 'Must attend consecutive upcoming classes to regain 75% examination eligibility.',
        },
        {
          key: 'safe',
          label: 'Satisfactory',
          minPercent: 75,
          maxPercent: 84.9,
          color: '#2E5A44',
          severity: 'safe',
          suggestedAction: 'Good standing. Maintain attendance buffer.',
        },
        {
          key: 'exemplary',
          label: 'Exemplary Attendance',
          minPercent: 85,
          maxPercent: 100,
          color: '#1B3B2B',
          severity: 'exemplary',
          suggestedAction: 'Distinction record. Eligible for honors academic certificate.',
        },
      ],
      examEligibilityPolicy: {
        enforced: true,
        officialNotice:
          'Regulation Section 4.2: Candidates securing less than 75% aggregate attendance in any theory course will not be permitted to appear for the End-Semester Examination without institutional condonation.',
      },
      leavePolicy: {
        approvedLeaveTreatment: 'excused_neutral',
        requireDoctorNoteAboveDays: 2,
        maxAllowedLeavesPerSemester: 12,
      },
      gradingScale: {
        scaleType: '10_point',
        gradeBands: [
          { grade: 'O', point: 10, minMarks: 90, maxMarks: 100, label: 'Outstanding' },
          { grade: 'A+', point: 9, minMarks: 80, maxMarks: 89, label: 'Excellent' },
          { grade: 'A', point: 8, minMarks: 70, maxMarks: 79, label: 'Very Good' },
          { grade: 'B+', point: 7, minMarks: 60, maxMarks: 69, label: 'Good' },
          { grade: 'B', point: 6, minMarks: 50, maxMarks: 59, label: 'Above Average' },
          { grade: 'C', point: 5, minMarks: 40, maxMarks: 49, label: 'Pass' },
          { grade: 'F', point: 0, minMarks: 0, maxMarks: 39, label: 'Fail' },
        ],
      },
      qrSettings: {
        tokenRotationSeconds: 20,
        sessionPinFallbackAllowed: true,
        antiProxyDisclaimer:
          'Notice: Dynamic QR codes validate active session participation and temporal freshness. Spot checks by faculty remain the definitive institutional attendance authority.',
      },
    });

    console.log('[Seeding]: Creating Users across all 5 roles...');
    const demoPassword = 'Demo@123';

    // 1. Admin
    const adminUser = await User.create({
      name: 'Dr. Katherine Howard',
      email: 'admin@saiq.edu',
      password: demoPassword,
      role: 'admin',
      phone: '+1 (555) 401-9021',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
    });

    // 2. Academic Coordinator
    const coordinatorUser = await User.create({
      name: 'Dr. Marcus Reed',
      email: 'coordinator@saiq.edu',
      password: demoPassword,
      role: 'coordinator',
      phone: '+1 (555) 402-8812',
      avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150',
    });

    // 3. Teachers
    const teacherElena = await User.create({
      name: 'Prof. Elena Vance',
      email: 'elena@saiq.edu',
      password: demoPassword,
      role: 'teacher',
      phone: '+1 (555) 892-1200',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150',
    });

    const teacherDavid = await User.create({
      name: 'Dr. David Kim',
      email: 'david@saiq.edu',
      password: demoPassword,
      role: 'teacher',
      phone: '+1 (555) 892-1344',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    });

    // 4. Students
    // Student 1: Aarav (At Risk ~68% attendance)
    const studentAarav = await User.create({
      name: 'Aarav Sharma',
      email: 'aarav@saiq.edu',
      password: demoPassword,
      role: 'student',
      phone: '+1 (555) 670-3411',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
    });

    // Student 2: Maya (High Achiever ~92% attendance)
    const studentMaya = await User.create({
      name: 'Maya Patel',
      email: 'maya@saiq.edu',
      password: demoPassword,
      role: 'student',
      phone: '+1 (555) 670-4490',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150',
    });

    // Student 3: Rohan (Steady ~80% attendance)
    const studentRohan = await User.create({
      name: 'Rohan Verma',
      email: 'rohan@saiq.edu',
      password: demoPassword,
      role: 'student',
      phone: '+1 (555) 670-8812',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    });

    // 5. Parent (Linked to Aarav Sharma)
    const parentRajiv = await User.create({
      name: 'Rajiv Sharma',
      email: 'rajiv@saiq.edu',
      password: demoPassword,
      role: 'parent',
      phone: '+1 (555) 912-8820',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    });

    console.log('[Seeding]: Creating Classes and Subjects...');
    const classCS5A = await Class.create({
      name: 'B.Tech Computer Science & Engineering',
      code: 'CS-5A',
      department: 'Computer Science',
      semester: 5,
      academicYear: '2026-2027',
      sections: ['A', 'B'],
      classTeacher: teacherElena._id,
    });

    const subDSA = await Subject.create({
      name: 'Data Structures & Algorithms',
      code: 'CS501',
      classId: classCS5A._id,
      teacher: teacherElena._id,
      credits: 4,
      totalPlannedHours: 45,
      syllabusTopics: ['Binary Trees', 'Balanced AVL Trees', 'Graph Algorithms', 'Dynamic Programming'],
    });

    const subDBMS = await Subject.create({
      name: 'Database Management Systems',
      code: 'CS502',
      classId: classCS5A._id,
      teacher: teacherDavid._id,
      credits: 4,
      totalPlannedHours: 40,
      syllabusTopics: ['Relational Algebra', 'Normalization & BCNF', 'Indexing & B-Trees', 'ACID Transactions'],
    });

    const subCN = await Subject.create({
      name: 'Computer Networks',
      code: 'CS503',
      classId: classCS5A._id,
      teacher: teacherElena._id,
      credits: 3,
      totalPlannedHours: 36,
      syllabusTopics: ['OSI Model', 'TCP/IP Flow Control', 'Routing Protocols: OSPF & BGP', 'DNS & HTTP/3'],
    });

    const subAI = await Subject.create({
      name: 'Artificial Intelligence & Heuristics',
      code: 'CS504',
      classId: classCS5A._id,
      teacher: teacherDavid._id,
      credits: 4,
      totalPlannedHours: 42,
      syllabusTopics: ['A* Search', 'Alpha-Beta Pruning', 'Knowledge Representation', 'Markov Decision Processes'],
    });

    const subSE = await Subject.create({
      name: 'Software Engineering & Ethics',
      code: 'CS505',
      classId: classCS5A._id,
      teacher: coordinatorUser._id,
      credits: 3,
      totalPlannedHours: 30,
      syllabusTopics: ['Agile & Scrum', 'CI/CD Pipelines', 'System Design Patterns', 'Engineering Ethics'],
    });

    const allSubjects = [subDSA, subDBMS, subCN, subAI, subSE];

    console.log('[Seeding]: Creating Profiles and Links...');
    // Teacher Profiles
    await TeacherProfile.create({
      user: teacherElena._id,
      facultyId: 'FAC-CS-01',
      department: 'Computer Science',
      designation: 'Associate Professor & Class Incharge',
      assignedClasses: [classCS5A._id],
      assignedSubjects: [subDSA._id, subCN._id],
      availabilityStatus: 'available',
      officeHours: 'Mon, Wed, Fri: 14:00 - 16:00',
      cabinNumber: 'Faculty Hall B, Room 208',
    });

    await TeacherProfile.create({
      user: teacherDavid._id,
      facultyId: 'FAC-CS-02',
      department: 'Computer Science',
      designation: 'Assistant Professor',
      assignedClasses: [classCS5A._id],
      assignedSubjects: [subDBMS._id, subAI._id],
      availabilityStatus: 'available',
      officeHours: 'Tue, Thu: 10:00 - 12:00',
      cabinNumber: 'Faculty Hall B, Room 214',
    });

    // Student Profiles
    await StudentProfile.create({
      user: studentAarav._id,
      rollNumber: '24CS101',
      classId: classCS5A._id,
      section: 'A',
      batchYear: '2024-2028',
      enrolledSubjects: allSubjects.map((s) => s._id),
      guardianContact: {
        name: 'Rajiv Sharma',
        phone: '+1 (555) 912-8820',
        email: 'rajiv@saiq.edu',
        relationship: 'Father',
      },
      address: '742 Evergreen Terrace, Springfield',
      cgpa: 7.4,
    });

    await StudentProfile.create({
      user: studentMaya._id,
      rollNumber: '24CS102',
      classId: classCS5A._id,
      section: 'A',
      batchYear: '2024-2028',
      enrolledSubjects: allSubjects.map((s) => s._id),
      guardianContact: {
        name: 'Sunita Patel',
        phone: '+1 (555) 304-9911',
        email: 'sunita.patel@example.com',
        relationship: 'Mother',
      },
      address: '108 West End Avenue, New York',
      cgpa: 9.2,
    });

    await StudentProfile.create({
      user: studentRohan._id,
      rollNumber: '24CS103',
      classId: classCS5A._id,
      section: 'A',
      batchYear: '2024-2028',
      enrolledSubjects: allSubjects.map((s) => s._id),
      guardianContact: {
        name: 'Vikas Verma',
        phone: '+1 (555) 412-0099',
        email: 'vikas.verma@example.com',
        relationship: 'Father',
      },
      address: '22 Baker Street, London',
      cgpa: 8.1,
    });

    // Parent Link (Rajiv -> Aarav)
    await ParentStudentLink.create({
      parent: parentRajiv._id,
      student: studentAarav._id,
      relationship: 'Father',
      isPrimaryGuardian: true,
      verifiedAt: new Date(),
    });

    console.log('[Seeding]: Populating 45 Days of Realistic Daily Attendance...');
    // Create attendance sessions & records for the past 45 days
    // Working days: exclude weekends (Saturday & Sunday)
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 45);

    const sessionsToInsert = [];
    const recordsToInsert = [];

    let dayCounter = 0;
    for (let d = new Date(startDate); d <= new Date(); d.setDate(d.getDate() + 1)) {
      const dayOfWeek = d.getDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) continue; // Skip weekend

      dayCounter++;
      // Rotate 2 subjects per day
      const subjectIndex1 = (dayCounter * 2) % allSubjects.length;
      const subjectIndex2 = (dayCounter * 2 + 1) % allSubjects.length;
      const daySubjects = [allSubjects[subjectIndex1], allSubjects[subjectIndex2]];

      for (const sub of daySubjects) {
        const sessionCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        const sessionDate = new Date(d);
        sessionDate.setHours(9 + (daySubjects.indexOf(sub) * 2), 0, 0, 0);

        const session = new AttendanceSession({
          sessionCode,
          subject: sub._id,
          classId: classCS5A._id,
          teacher: sub.teacher,
          date: sessionDate,
          startTime: sessionDate,
          endTime: new Date(sessionDate.getTime() + 50 * 60 * 1000),
          status: 'closed',
          qrSecretToken: generateSessionToken(sessionCode),
          qrExpiryTimestamp: new Date(sessionDate.getTime() + 30 * 1000),
          lectureTopic: `${sub.name}: Lecture Unit ${dayCounter}`,
          room: 'Hall 101',
        });

        sessionsToInsert.push(session);

        // Determine attendance for Aarav, Maya, Rohan
        // Aarav: attends ~68% (misses about 1 in 3 classes)
        // Maya: attends ~92% (rarely misses)
        // Rohan: attends ~80%
        const isAaravPresent = dayCounter % 3 !== 0;
        const isMayaPresent = dayCounter % 12 !== 0;
        const isRohanPresent = dayCounter % 5 !== 0;

        // Aarav
        recordsToInsert.push({
          session: session._id,
          student: studentAarav._id,
          subject: sub._id,
          classId: classCS5A._id,
          date: sessionDate,
          status: isAaravPresent ? 'present' : (dayCounter === 15 ? 'excused_leave' : 'absent'),
          verificationMethod: isAaravPresent ? 'dynamic_qr' : 'manual_roster',
          markedAt: isAaravPresent ? new Date(sessionDate.getTime() + 3 * 60 * 1000) : sessionDate,
        });

        // Maya
        recordsToInsert.push({
          session: session._id,
          student: studentMaya._id,
          subject: sub._id,
          classId: classCS5A._id,
          date: sessionDate,
          status: isMayaPresent ? 'present' : 'absent',
          verificationMethod: isMayaPresent ? 'dynamic_qr' : 'manual_roster',
          markedAt: new Date(sessionDate.getTime() + 2 * 60 * 1000),
        });

        // Rohan
        recordsToInsert.push({
          session: session._id,
          student: studentRohan._id,
          subject: sub._id,
          classId: classCS5A._id,
          date: sessionDate,
          status: isRohanPresent ? 'present' : 'absent',
          verificationMethod: isRohanPresent ? 'dynamic_qr' : 'manual_roster',
          markedAt: new Date(sessionDate.getTime() + 4 * 60 * 1000),
        });
      }
    }

    await AttendanceSession.insertMany(sessionsToInsert);
    await AttendanceRecord.insertMany(recordsToInsert);
    console.log(`[Seeding]: Created ${sessionsToInsert.length} sessions and ${recordsToInsert.length} attendance records.`);

    console.log('[Seeding]: Creating Leave Applications...');
    // Approved medical leave for Aarav
    const medLeaveStart = new Date();
    medLeaveStart.setDate(medLeaveStart.getDate() - 15);
    const medLeaveEnd = new Date(medLeaveStart);
    medLeaveEnd.setDate(medLeaveEnd.getDate() + 1);

    await LeaveApplication.create({
      student: studentAarav._id,
      startDate: medLeaveStart,
      endDate: medLeaveEnd,
      totalDays: 2,
      reasonCategory: 'medical',
      reasonDetails: 'Severe viral fever and throat infection with physician bedrest recommendation.',
      status: 'approved',
      reviewedBy: teacherElena._id,
      reviewRemarks: 'Approved as Excused Leave per medical certificate verification.',
      reviewedAt: new Date(),
    });

    // Pending academic leave for Maya
    const acadLeaveStart = new Date();
    acadLeaveStart.setDate(acadLeaveStart.getDate() + 2);
    const acadLeaveEnd = new Date(acadLeaveStart);
    acadLeaveEnd.setDate(acadLeaveEnd.getDate() + 2);

    await LeaveApplication.create({
      student: studentMaya._id,
      startDate: acadLeaveStart,
      endDate: acadLeaveEnd,
      totalDays: 3,
      reasonCategory: 'academic_event',
      reasonDetails: 'Representing college at Inter-University ACM ICPC Regional Programming Contest.',
      status: 'pending',
    });

    console.log('[Seeding]: Creating Notes and Study Resources for Absence Recovery...');
    const resources = [
      {
        title: 'Binary Search Trees & AVL Rotations Comprehensive Guide',
        description: 'Complete lecture slides, balanced rotation diagrams, and implementation code for Lecture Unit 12.',
        subject: subDSA._id,
        classId: classCS5A._id,
        uploadedBy: teacherElena._id,
        fileUrl: '/uploads/sample_lecture_notes.pdf',
        fileName: 'CS501_AVL_Trees_Unit12.pdf',
        fileType: 'pdf',
        fileSize: '2.4 MB',
        classSessionDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        lectureTopic: 'AVL Tree Self-Balancing Rotations',
        tags: ['AVL Trees', 'Data Structures', 'Unit 3'],
        downloadCount: 38,
      },
      {
        title: 'Database Normalization: 1NF through BCNF with Solved Examples',
        description: 'Practice problem sets, decomposition anomalies, and functional dependency solutions.',
        subject: subDBMS._id,
        classId: classCS5A._id,
        uploadedBy: teacherDavid._id,
        fileUrl: '/uploads/sample_lecture_notes.pdf',
        fileName: 'CS502_Normalization_BCNF.pdf',
        fileType: 'pdf',
        fileSize: '3.1 MB',
        classSessionDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        lectureTopic: 'Relational Normalization & BCNF',
        tags: ['DBMS', 'Normalization', 'Relational Models'],
        downloadCount: 45,
      },
      {
        title: 'TCP Sliding Window & Congestion Control Architecture',
        description: 'Detailed explanation of slow start, congestion avoidance, fast retransmit, and packet tracer captures.',
        subject: subCN._id,
        classId: classCS5A._id,
        uploadedBy: teacherElena._id,
        fileUrl: '/uploads/sample_lecture_notes.pdf',
        fileName: 'CS503_TCP_Congestion_Control.pdf',
        fileType: 'pdf',
        fileSize: '1.9 MB',
        classSessionDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        lectureTopic: 'TCP Congestion Control Algorithms',
        tags: ['Networks', 'TCP/IP', 'Transport Layer'],
        downloadCount: 29,
      },
      {
        title: 'Heuristic Search: A* Algorithm & Admissibility Criteria',
        description: 'Proof of optimality for admissible heuristics, grid pathfinding code in Python.',
        subject: subAI._id,
        classId: classCS5A._id,
        uploadedBy: teacherDavid._id,
        fileUrl: '/uploads/sample_lecture_notes.pdf',
        fileName: 'CS504_AStar_Search_Algorithms.pdf',
        fileType: 'pdf',
        fileSize: '2.8 MB',
        classSessionDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        lectureTopic: 'Informed Search Strategies & A*',
        tags: ['AI', 'Heuristics', 'Search Trees'],
        downloadCount: 52,
      },
    ];

    await Resource.insertMany(resources);

    console.log('[Seeding]: Creating Academic Scores & CGPA Records...');
    const academicScores = [
      // Aarav
      { student: studentAarav._id, subject: subDSA._id, semester: 5, internal1: 14, internal2: 15, assignmentScore: 8, midtermMarks: 18, endSemMarks: 36, totalMarks: 73, gradeLetter: 'A', gradePoint: 8, credits: 4 },
      { student: studentAarav._id, subject: subDBMS._id, semester: 5, internal1: 15, internal2: 16, assignmentScore: 7, midtermMarks: 19, endSemMarks: 38, totalMarks: 76, gradeLetter: 'A', gradePoint: 8, credits: 4 },
      { student: studentAarav._id, subject: subCN._id, semester: 5, internal1: 12, internal2: 13, assignmentScore: 6, midtermMarks: 15, endSemMarks: 32, totalMarks: 66, gradeLetter: 'B+', gradePoint: 7, credits: 3 },
      { student: studentAarav._id, subject: subAI._id, semester: 5, internal1: 16, internal2: 14, assignmentScore: 8, midtermMarks: 17, endSemMarks: 37, totalMarks: 75, gradeLetter: 'A', gradePoint: 8, credits: 4 },
      { student: studentAarav._id, subject: subSE._id, semester: 5, internal1: 13, internal2: 15, assignmentScore: 8, midtermMarks: 18, endSemMarks: 34, totalMarks: 72, gradeLetter: 'A', gradePoint: 8, credits: 3 },

      // Maya
      { student: studentMaya._id, subject: subDSA._id, semester: 5, internal1: 19, internal2: 20, assignmentScore: 10, midtermMarks: 24, endSemMarks: 47, totalMarks: 94, gradeLetter: 'O', gradePoint: 10, credits: 4 },
      { student: studentMaya._id, subject: subDBMS._id, semester: 5, internal1: 18, internal2: 19, assignmentScore: 9, midtermMarks: 23, endSemMarks: 45, totalMarks: 91, gradeLetter: 'O', gradePoint: 10, credits: 4 },
      { student: studentMaya._id, subject: subCN._id, semester: 5, internal1: 18, internal2: 18, assignmentScore: 9, midtermMarks: 22, endSemMarks: 44, totalMarks: 89, gradeLetter: 'A+', gradePoint: 9, credits: 3 },
      { student: studentMaya._id, subject: subAI._id, semester: 5, internal1: 19, internal2: 20, assignmentScore: 10, midtermMarks: 24, endSemMarks: 48, totalMarks: 95, gradeLetter: 'O', gradePoint: 10, credits: 4 },
      { student: studentMaya._id, subject: subSE._id, semester: 5, internal1: 17, internal2: 18, assignmentScore: 9, midtermMarks: 21, endSemMarks: 43, totalMarks: 87, gradeLetter: 'A+', gradePoint: 9, credits: 3 },
    ];

    await AcademicScore.insertMany(academicScores);

    console.log('[Seeding]: Creating Timetable & Schedules...');
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const timeSlots = ['09:00 - 10:00', '10:15 - 11:15', '11:30 - 12:30', '13:30 - 14:30', '14:45 - 15:45'];

    const timetableEntries = [];
    days.forEach((day, dIdx) => {
      timeSlots.forEach((slot, sIdx) => {
        const sub = allSubjects[(dIdx + sIdx) % allSubjects.length];
        timetableEntries.push({
          classId: classCS5A._id,
          subject: sub._id,
          teacher: sub.teacher,
          dayOfWeek: day,
          timeSlot: slot,
          room: `Hall ${101 + (sIdx % 3)}`,
          isSubstituteAssigned: false,
        });
      });
    });

    await Timetable.insertMany(timetableEntries);

    console.log('[Seeding]: Creating Realistic Notifications and Parent Alerts (Correction #3)...');
    // 1. Parent unacknowledged shortage alert (demonstrates Parent alert acknowledgement)
    await Notification.create({
      recipient: parentRajiv._id,
      sender: adminUser._id,
      type: 'shortage_warning',
      title: 'Urgent: Attendance Shortage Notice for Aarav Sharma',
      message:
        'Aarav Sharma has an aggregate attendance of 68.4%, which is currently below the mandatory institutional threshold of 75%. Please review the subject breakdown and advise your ward to attend upcoming lectures.',
      data: { studentId: studentAarav._id, currentPercentage: 68.4, threshold: 75 },
      channel: 'in_app',
      isSimulatedAlert: false,
      requiresAcknowledgement: true,
      acknowledged: false,
      deduplicationKey: `shortage_${studentAarav._id}_week42`,
    });

    // 2. Simulated SMS alert for Parent
    await Notification.create({
      recipient: parentRajiv._id,
      sender: adminUser._id,
      type: 'shortage_warning',
      title: '[SMS PREVIEW] Attendance Shortage Notice',
      message:
        'SAIQ ALERT: Aarav Sharma attendance dropped to 68.4% (Threshold: 75%). Please log into the SAIQ Parent Portal for full analytics and recovery steps.',
      data: { studentId: studentAarav._id, currentPercentage: 68.4, threshold: 75 },
      channel: 'sms_simulated',
      isSimulatedAlert: true,
      simulatedDelivery: {
        destination: '+1 (555) 912-8820',
        providerStatus: 'DELIVERED (SIMULATED SMS GATEWAY)',
        sentAt: new Date(Date.now() - 3600000),
      },
      requiresAcknowledgement: false,
      deduplicationKey: `sms_shortage_${studentAarav._id}_week42`,
    });

    // 3. Parent absence notification
    await Notification.create({
      recipient: parentRajiv._id,
      sender: teacherElena._id,
      type: 'absence_alert',
      title: 'Absence Recorded: Aarav Sharma (Computer Networks)',
      message: 'Aarav Sharma was marked absent for Computer Networks (CS503) on yesterday afternoon lecture.',
      channel: 'in_app',
      isSimulatedAlert: false,
      isRead: false,
      requiresAcknowledgement: false,
    });

    // 4. Student Notification for Aarav
    await Notification.create({
      recipient: studentAarav._id,
      sender: adminUser._id,
      type: 'shortage_warning',
      title: 'Attendance Shortage Warning (68.4%)',
      message:
        'Your aggregate attendance is 68.4%, below the 75% examination threshold. Open the What-If Simulator and Absence Recovery Assistant to plan your recovery.',
      channel: 'in_app',
      isRead: false,
    });

    // 5. Student Leave update
    await Notification.create({
      recipient: studentAarav._id,
      sender: teacherElena._id,
      type: 'leave_update',
      title: 'Medical Leave Approved',
      message: 'Your medical leave application has been approved by Prof. Elena Vance as Excused Leave.',
      channel: 'in_app',
      isRead: true,
    });

    console.log('[Seeding]: Creating Initial Feedback Ticket...');
    await Feedback.create({
      ticketId: 'FB-10492',
      submittedBy: studentAarav._id,
      category: 'attendance_discrepancy',
      subject: 'Correction requested for CS501 lecture on Nov 4',
      description: 'I was present during the DSA lecture on November 4th but could not scan the QR due to low camera lighting. Requesting attendance verification.',
      relatedSubjectId: subDSA._id,
      status: 'under_review',
      officialResponse: 'Under review by Prof. Elena Vance against physical roster sign-in sheet.',
      respondedBy: teacherElena._id,
      respondedAt: new Date(),
    });

    console.log('\n======================================================');
    console.log('✅ SAIQ DATABASE SEEDING COMPLETED SUCCESSFULLY!');
    console.log('======================================================');
    console.log('Institutional Policies: Configurable Thresholds & Exam Notices active');
    console.log('Pre-Configured Demo Accounts (Password for all: Demo@123):');
    console.log('1. Student (At Risk):         aarav@saiq.edu        (Aarav Sharma - 68.4% attendance)');
    console.log('2. Student (High Achiever):    maya@saiq.edu         (Maya Patel - 92.1% attendance)');
    console.log('3. Teacher:                   elena@saiq.edu        (Prof. Elena Vance - CS Dept)');
    console.log('4. Parent:                    rajiv@saiq.edu        (Rajiv Sharma - Linked to Aarav)');
    console.log('5. Administrator:             admin@saiq.edu        (Dr. Katherine Howard)');
    console.log('6. Academic Coordinator:      coordinator@saiq.edu  (Dr. Marcus Reed)');
    console.log('======================================================\n');

    process.exit(0);
  } catch (error) {
    console.error('[Seeding Error]:', error);
    process.exit(1);
  }
};

seedData();
