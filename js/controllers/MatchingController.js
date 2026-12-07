/**
 * <<control>> MatchingController (Deliverable 2 DDR 1).
 * Manages 9-question StudentProfiles, balanced high-with-low team matching (0-100 score),
 * and automated match email notifications (FR4, FR5, FR6, FR7, NFR1, BR1, BR2).
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Controllers = GS.Controllers || {};

  function chooseTeamSizes(nStudents, minSize, maxSize) {
    if (nStudents < minSize) return null;
    const minK = Math.ceil(nStudents / maxSize);
    const maxK = Math.floor(nStudents / minSize);
    if (minK > maxK) return null;
    const k = minK;
    const base = Math.floor(nStudents / k);
    const rem = nStudents % k;
    return Array.from({ length: k }, (_, i) => base + (i < rem ? 1 : 0));
  }

  function stdDev(values) {
    const mean = values.reduce((s, v) => s + v, 0) / values.length;
    const variance = values.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
  }

  GS.Controllers.MatchingController = {
    getStudentProfile(studentID) {
      const raw = GS.Store.getState().studentProfiles.find((p) => p.studentID === studentID);
      if (!raw) return null;
      const entity = new GS.Entities.StudentProfile(raw);
      return {
        ...entity,
        availabilityTotal: entity.availabilityTotal(),
        skillTotal: entity.skillTotal(),
        workStyleTotal: entity.workStyleTotal(),
        totalScore: entity.totalScore(),
      };
    },

    saveStudentProfile(student, payload) {
      return GS.UIUtils.measureOp(() => {
        if (!student || student.role !== "student") {
          throw new Error("Only students can save a student profile.");
        }
        const keys = [
          "q_avail_1", "q_avail_2", "q_avail_3",
          "q_skill_1", "q_skill_2", "q_skill_3",
          "q_style_1", "q_style_2", "q_style_3",
        ];
        const clean = {};
        for (const k of keys) {
          const v = Number(payload[k]);
          if (!Number.isInteger(v) || v < 1 || v > 5) {
            throw new Error(`Rating for ${k} must be an integer between 1 and 5.`);
          }
          clean[k] = v;
        }

        const db = GS.Store.getState();
        const existingIdx = db.studentProfiles.findIndex((p) => p.studentID === student.userID);
        const now = new Date().toISOString();
        const record = {
          profileID: existingIdx >= 0 ? db.studentProfiles[existingIdx].profileID : GS.Store.nextId("studentProfiles"),
          studentID: student.userID,
          ...clean,
          skillTags: (payload.skillTags || "").trim().slice(0, 200),
          availabilitySummary: (payload.availabilitySummary || "").trim().slice(0, 150),
          workStyleSummary: (payload.workStyleSummary || "").trim().slice(0, 150),
          updatedAt: now,
        };

        if (existingIdx >= 0) db.studentProfiles[existingIdx] = record;
        else db.studentProfiles.push(record);

        GS.Store.save();
        return this.getStudentProfile(student.userID);
      });
    },

    calculateMatchScore(profiles, cohortMeanTotal = 27.0) {
      if (!profiles.length) {
        return { score: 0, breakdown: { balance: 0, availability: 0, skillAndStyle: 0, teamAvgPoints: 0 } };
      }

      // 1. Balanced team strength (40%): rewards pairing higher + lower total scores near cohort mean
      const totals = profiles.map((p) => p.totalScore());
      const teamMean = totals.reduce((a, b) => a + b, 0) / totals.length;
      const balanceComponent = Math.max(0, 100 - Math.abs(teamMean - cohortMeanTotal) * 5.5);

      // 2. Availability alignment (35%): rewards low spread in schedule ratings
      const availStds = [0, 1, 2].map((i) => stdDev(profiles.map((p) => p.availabilityVector()[i])));
      const avgAvailStd = availStds.reduce((a, b) => a + b, 0) / 3;
      const availabilityComponent = Math.max(0, 100 - avgAvailStd * 38);

      // 3. Complementary skill coverage & work-style harmony (25%)
      const maxSkills = [0, 1, 2].map((i) => Math.max(...profiles.map((p) => p.skillVector()[i])));
      const skillCoverage = (maxSkills.reduce((a, b) => a + b, 0) / 15) * 100;
      const styleStds = [0, 1, 2].map((i) => stdDev(profiles.map((p) => p.workStyleVector()[i])));
      const styleFit = Math.max(0, 100 - (styleStds.reduce((a, b) => a + b, 0) / 3) * 32);
      const skillAndStyleComponent = 0.55 * skillCoverage + 0.45 * styleFit;

      const score = Math.max(
        0,
        Math.min(100, Math.round(0.40 * balanceComponent + 0.35 * availabilityComponent + 0.25 * skillAndStyleComponent))
      );

      return {
        score,
        breakdown: {
          balance: Math.round(balanceComponent),
          availability: Math.round(availabilityComponent),
          skillAndStyle: Math.round(skillAndStyleComponent),
          teamAvgPoints: Number(teamMean.toFixed(1)),
        },
      };
    },

    generateTeams(user, courseID) {
      return GS.UIUtils.measureOp(() => {
        const db = GS.Store.getState();
        const course = db.courses.find((c) => c.courseID === courseID);
        if (!course) throw new Error("Course not found.");

        if (user.role === "instructor" && course.instructorID !== user.userID) {
          throw new Error("Forbidden: You do not own this course.");
        }
        if (
          user.role === "student" &&
          !db.enrollments.some((e) => e.courseID === courseID && e.studentID === user.userID)
        ) {
          throw new Error("Forbidden: You are not enrolled in this course.");
        }
        return this.generateTeamsInternal(courseID, true);
      });
    },

    generateTeamsInternal(courseID, sendEmails = true) {
      const started = performance.now();
      const db = GS.Store.getState();
      const course = db.courses.find((c) => c.courseID === courseID);
      if (!course) throw new Error("Course not found.");

      const courseEnrollments = db.enrollments.filter((e) => e.courseID === courseID);
      const ready = [];
      const missingProfiles = [];

      courseEnrollments.forEach((e) => {
        const user = db.users.find((u) => u.userID === e.studentID);
        const profRaw = db.studentProfiles.find((p) => p.studentID === e.studentID);
        if (!profRaw) {
          missingProfiles.push({ studentID: e.studentID, name: user ? user.name : "Student" });
        } else {
          ready.push({
            enrollment: e,
            studentID: e.studentID,
            name: user.name,
            email: user.email,
            studentNumber: user.studentNumber,
            profile: new GS.Entities.StudentProfile(profRaw),
          });
        }
      });

      const sizes = chooseTeamSizes(ready.length, course.minTeamSize, course.maxTeamSize);
      if (!sizes) {
        throw new Error(
          `Cannot form teams strictly within ${course.minTeamSize}-${course.maxTeamSize} members for ${ready.length} profile-ready student(s) (BR2).`
        );
      }

      // Sort descending by total 9-question score, tie-breaking by availability
      ready.sort((a, b) => {
        const diff = b.profile.totalScore() - a.profile.totalScore();
        return diff !== 0 ? diff : b.profile.availabilityTotal() - a.profile.availabilityTotal();
      });
      const cohortMean = ready.reduce((s, r) => s + r.profile.totalScore(), 0) / ready.length;

      // High-with-low snake draft assignment
      const numTeams = sizes.length;
      const buckets = Array.from({ length: numTeams }, () => []);
      let direction = 1;
      let idx = 0;

      for (const rec of ready) {
        let placed = false;
        for (let tries = 0; tries < numTeams * 2; tries++) {
          if (buckets[idx].length < sizes[idx]) {
            buckets[idx].push(rec);
            placed = true;
            break;
          }
          idx += direction;
          if (idx >= numTeams) { direction = -1; idx = numTeams - 1; }
          else if (idx < 0) { direction = 1; idx = 0; }
        }
        if (!placed) {
          const fallback = buckets.find((b, i) => b.length < sizes[i]);
          if (fallback) fallback.push(rec);
        }
        idx += direction;
        if (idx >= numTeams) { direction = -1; idx = numTeams - 1; }
        else if (idx < 0) { direction = 1; idx = 0; }
      }

      // Clear previous teams for this course (BR1: one team per student per course)
      const oldTeamIDs = db.teams.filter((t) => t.courseID === courseID).map((t) => t.teamID);
      db.teams = db.teams.filter((t) => t.courseID !== courseID);
      db.tasks = db.tasks.filter((tk) => !oldTeamIDs.includes(tk.teamID));
      db.issueReports = db.issueReports.filter((ir) => !oldTeamIDs.includes(ir.teamID));
      courseEnrollments.forEach((e) => { e.teamID = null; });

      const createdTeams = [];
      let notificationsSent = 0;

      buckets.forEach((members, i) => {
        const { score, breakdown } = this.calculateMatchScore(
          members.map((m) => m.profile),
          cohortMean
        );
        const team = new GS.Entities.Team({
          teamID: GS.Store.nextId("teams"),
          courseID,
          teamName: `Team ${i + 1}`,
          matchScore: score,
          minTeamSize: course.minTeamSize,
          maxTeamSize: course.maxTeamSize,
          scoreBreakdown: breakdown,
        });
        db.teams.push(team);

        members.forEach((m) => {
          m.enrollment.teamID = team.teamID;
        });

        const teamPayload = {
          ...team,
          courseCode: course.courseCode,
          courseName: course.courseName,
          members: members.map((m) => ({
            studentID: m.studentID,
            name: m.name,
            email: m.email,
            studentNumber: m.studentNumber,
            totalScore: m.profile.totalScore(),
          })),
        };
        createdTeams.push(teamPayload);

        if (sendEmails) {
          const names = teamPayload.members.map((m) => m.name);
          teamPayload.members.forEach((m) => {
            GS.Services.EmailService.sendMatchEmail({
              studentID: m.studentID,
              recipientEmail: m.email,
              studentName: m.name,
              courseID,
              courseCode: course.courseCode,
              courseName: course.courseName,
              teamID: team.teamID,
              teamName: team.teamName,
              matchScore: team.matchScore,
              teammates: names,
            });
            notificationsSent += 1;
          });
        }
      });

      GS.Store.save();
      const elapsedMs = Number((performance.now() - started).toFixed(2));
      return {
        courseID,
        courseCode: course.courseCode,
        teams: createdTeams,
        missingProfiles,
        notificationsSent,
        elapsedMs,
        withinNFR1: elapsedMs < GS.Constants.MAX_MATCH_TIME_MS,
      };
    },

    getNotifications(user) {
      const db = GS.Store.getState();
      if (user.role === "student") {
        return db.emailNotifications.filter((n) => n.recipientStudentID === user.userID);
      }
      const ownedCourseIDs = db.courses
        .filter((c) => c.instructorID === user.userID)
        .map((c) => c.courseID);
      return db.emailNotifications.filter((n) => ownedCourseIDs.includes(n.courseID));
    },
  };
})(window);
