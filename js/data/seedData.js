/**
 * Realistic York University ITEC 4010 & ITEC 3020 seed dataset.
 * Demonstrates pre-matched teams, an unmatched course ready for live matching,
 * a student with 0..1 missing profile (nkim), and an unenrolled student (ctremblay).
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Data = GS.Data || {};

  GS.Data.createSeedDatabase = function createSeedDatabase() {
    const pw = GS.Services.SSOService.hashPassword("york1234");
    const now = new Date().toISOString();

    const users = [
      {
        userID: 1,
        username: "dkwan",
        email: "dkwan@yorku.ca",
        name: "Professor David Kwan",
        role: "instructor",
        instructorNumber: "INST-4010",
        department: "School of Information Technology",
        passwordHash: pw,
        createdAt: now,
      },
      { userID: 2, username: "dlin", email: "dlin@my.yorku.ca", name: "Danny Lin", role: "student", studentNumber: "220642690", passwordHash: pw, createdAt: now },
      { userID: 3, username: "alogathasan", email: "alogathasan@my.yorku.ca", name: "Abilaksan Logathasan", role: "student", studentNumber: "218671222", passwordHash: pw, createdAt: now },
      { userID: 4, username: "jpathmanathan", email: "jpathmanathan@my.yorku.ca", name: "Jouhan Pathmanathan", role: "student", studentNumber: "218210567", passwordHash: pw, createdAt: now },
      { userID: 5, username: "gwu", email: "gwu@my.yorku.ca", name: "Gordon Wu", role: "student", studentNumber: "219943422", passwordHash: pw, createdAt: now },
      { userID: 6, username: "mpatel", email: "mpatel@my.yorku.ca", name: "Maya Patel", role: "student", studentNumber: "221104512", passwordHash: pw, createdAt: now },
      { userID: 7, username: "echen", email: "echen@my.yorku.ca", name: "Ethan Chen", role: "student", studentNumber: "220883104", passwordHash: pw, createdAt: now },
      { userID: 8, username: "salvarez", email: "salvarez@my.yorku.ca", name: "Sofia Alvarez", role: "student", studentNumber: "221349008", passwordHash: pw, createdAt: now },
      { userID: 9, username: "loconnor", email: "loconnor@my.yorku.ca", name: "Liam O'Connor", role: "student", studentNumber: "219442019", passwordHash: pw, createdAt: now },
      // Noah Kim starts WITHOUT a profile (0..1 StudentProfile demonstration)
      { userID: 10, username: "nkim", email: "nkim@my.yorku.ca", name: "Noah Kim", role: "student", studentNumber: "220512889", passwordHash: pw, createdAt: now },
      // Chloe Tremblay is not yet enrolled in ITEC4010A (join-by-code demo)
      { userID: 11, username: "ctremblay", email: "ctremblay@my.yorku.ca", name: "Chloe Tremblay", role: "student", studentNumber: "221009341", passwordHash: pw, createdAt: now },
    ];

    const studentProfiles = [
      { profileID: 1, studentID: 2, q_avail_1: 5, q_avail_2: 4, q_avail_3: 5, q_skill_1: 5, q_skill_2: 4, q_skill_3: 4, q_style_1: 5, q_style_2: 4, q_style_3: 5, skillTags: "Python, SQL, System Architecture", availabilitySummary: "Weekday evenings & weekends", workStyleSummary: "Early starter, structured milestones", updatedAt: now },
      { profileID: 2, studentID: 3, q_avail_1: 4, q_avail_2: 4, q_avail_3: 5, q_skill_1: 4, q_skill_2: 5, q_skill_3: 4, q_style_1: 4, q_style_2: 5, q_style_3: 4, skillTags: "Full-Stack, UML Design, APIs", availabilitySummary: "Flexible evenings & Sundays", workStyleSummary: "Collaborative coordinator", updatedAt: now },
      { profileID: 3, studentID: 4, q_avail_1: 4, q_avail_2: 3, q_avail_3: 4, q_skill_1: 3, q_skill_2: 4, q_skill_3: 5, q_style_1: 4, q_style_2: 3, q_style_3: 4, skillTags: "UI/UX, Moqups, Frontend, Testing", availabilitySummary: "Mon/Wed/Fri evenings", workStyleSummary: "Detail-oriented & steady", updatedAt: now },
      { profileID: 4, studentID: 5, q_avail_1: 5, q_avail_2: 4, q_avail_3: 4, q_skill_1: 3, q_skill_2: 3, q_skill_3: 5, q_style_1: 4, q_style_2: 3, q_style_3: 5, skillTags: "Documentation, QA, Data Modeling", availabilitySummary: "Evenings & Saturday afternoons", workStyleSummary: "Organized & reliable", updatedAt: now },
      { profileID: 5, studentID: 6, q_avail_1: 5, q_avail_2: 5, q_avail_3: 5, q_skill_1: 5, q_skill_2: 5, q_skill_3: 3, q_style_1: 5, q_style_2: 5, q_style_3: 4, skillTags: "Java, Backend, Databases", availabilitySummary: "Most evenings & weekends", workStyleSummary: "Proactive technical lead", updatedAt: now },
      { profileID: 6, studentID: 7, q_avail_1: 3, q_avail_2: 4, q_avail_3: 4, q_skill_1: 3, q_skill_2: 3, q_skill_3: 4, q_style_1: 3, q_style_2: 2, q_style_3: 4, skillTags: "Frontend, CSS, Wireframing", availabilitySummary: "Tue/Thu evenings & weekends", workStyleSummary: "Supportive contributor", updatedAt: now },
      { profileID: 7, studentID: 8, q_avail_1: 4, q_avail_2: 5, q_avail_3: 4, q_skill_1: 4, q_skill_2: 3, q_skill_3: 5, q_style_1: 4, q_style_2: 4, q_style_3: 4, skillTags: "Product Design, Testing, Docs", availabilitySummary: "Evenings after 7 PM", workStyleSummary: "Communicative & balanced", updatedAt: now },
      { profileID: 8, studentID: 9, q_avail_1: 2, q_avail_2: 3, q_avail_3: 3, q_skill_1: 2, q_skill_2: 3, q_skill_3: 3, q_style_1: 3, q_style_2: 2, q_style_3: 3, skillTags: "HTML/JS, Research, Slides", availabilitySummary: "Weekends primarily", workStyleSummary: "Flexible pace", updatedAt: now },
      { profileID: 9, studentID: 11, q_avail_1: 4, q_avail_2: 4, q_avail_3: 4, q_skill_1: 4, q_skill_2: 4, q_skill_3: 4, q_style_1: 4, q_style_2: 3, q_style_3: 4, skillTags: "React, Node.js, Testing", availabilitySummary: "Weekday evenings", workStyleSummary: "Structured & punctual", updatedAt: now },
    ];

    const courses = [
      {
        courseID: 1,
        courseName: "ITEC 4010 A - Systems Analysis and Design",
        courseCode: "ITEC4010A",
        minTeamSize: 3,
        maxTeamSize: 4,
        instructorID: 1,
        createdAt: now,
      },
      {
        courseID: 2,
        courseName: "ITEC 3020 B - Web Technologies",
        courseCode: "ITEC3020B",
        minTeamSize: 2,
        maxTeamSize: 3,
        instructorID: 1,
        createdAt: now,
      },
    ];

    // Enroll students 2..10 into ITEC4010A (8 profile-ready + nkim without profile)
    // Enroll students 2,3,4,5,6,11 into ITEC3020B (6 profile-ready, unmatched for live demo)
    const enrollments = [];
    let eid = 1;
    [2, 3, 4, 5, 6, 7, 8, 9, 10].forEach((sid) => {
      enrollments.push({ enrollmentID: eid++, studentID: sid, courseID: 1, teamID: null, enrollmentDate: now });
    });
    [2, 3, 4, 5, 6, 11].forEach((sid) => {
      enrollments.push({ enrollmentID: eid++, studentID: sid, courseID: 2, teamID: null, enrollmentDate: now });
    });

    const loginLogs = [
      { logID: 3, userID: null, usernameAttempted: "unknown_user", role: null, success: false, reason: "User not found", attemptedAt: now },
      { logID: 2, userID: 2, usernameAttempted: "dlin", role: "student", success: true, reason: "SSO Access Granted", attemptedAt: now },
      { logID: 1, userID: 1, usernameAttempted: "dkwan", role: "instructor", success: true, reason: "SSO Access Granted", attemptedAt: now },
    ];

    return {
      counters: {
        users: 12,
        studentProfiles: 10,
        courses: 3,
        enrollments: eid,
        teams: 1,
        tasks: 1,
        issueReports: 1,
        loginLogs: 4,
        emailNotifications: 1,
        backups: 1,
      },
      users,
      studentProfiles,
      courses,
      enrollments,
      teams: [],
      tasks: [],
      issueReports: [],
      loginLogs,
      emailNotifications: [],
      backups: [],
    };
  };
})(window);
