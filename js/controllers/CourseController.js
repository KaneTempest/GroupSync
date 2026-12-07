/**
 * <<control>> CourseController (Deliverable 2 DDR 1).
 * Handles Instructor course CRUD and Student enrollment via unique code (FR2, FR3, BR1-BR3).
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Controllers = GS.Controllers || {};

  function generateUniqueCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "GS";
    for (let i = 0; i < 5; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  GS.Controllers.CourseController = {
    createCourse(user, { courseName, courseCode, minTeamSize, maxTeamSize }) {
      return GS.UIUtils.measureOp(() => {
        if (!user || user.role !== "instructor") {
          throw new Error("Forbidden (BR3): Only instructors can create courses.");
        }
        const name = (courseName || "").trim();
        if (!name) throw new Error("Course name is required.");

        const minSize = Number(minTeamSize);
        const maxSize = Number(maxTeamSize);
        if (!Number.isInteger(minSize) || !Number.isInteger(maxSize) || minSize < 2 || maxSize < minSize || maxSize > 12) {
          throw new Error("Team size must satisfy 2 <= min <= max <= 12 (BR2).");
        }

        const code = ((courseCode || "").trim().toUpperCase().replace(/\s+/g, "")) || generateUniqueCode();
        const db = GS.Store.getState();
        if (db.courses.some((c) => c.courseCode.toUpperCase() === code)) {
          throw new Error(`Course code "${code}" already exists. Choose a unique code.`);
        }

        const course = new GS.Entities.Course({
          courseID: GS.Store.nextId("courses"),
          courseName: name,
          courseCode: code,
          minTeamSize: minSize,
          maxTeamSize: maxSize,
          instructorID: user.userID,
        });
        db.courses.push(course);
        GS.Store.save();
        return course;
      });
    },

    deleteCourse(user, courseID) {
      return GS.UIUtils.measureOp(() => {
        if (!user || user.role !== "instructor") {
          throw new Error("Forbidden (BR3): Only instructors can delete courses.");
        }
        const db = GS.Store.getState();
        const idx = db.courses.findIndex((c) => c.courseID === courseID && c.instructorID === user.userID);
        if (idx === -1) throw new Error("Course not found.");

        const teamIDs = db.teams.filter((t) => t.courseID === courseID).map((t) => t.teamID);
        db.courses.splice(idx, 1);
        db.enrollments = db.enrollments.filter((e) => e.courseID !== courseID);
        db.teams = db.teams.filter((t) => t.courseID !== courseID);
        db.tasks = db.tasks.filter((tk) => !teamIDs.includes(tk.teamID));
        db.issueReports = db.issueReports.filter((ir) => !teamIDs.includes(ir.teamID));
        db.emailNotifications = db.emailNotifications.filter((n) => n.courseID !== courseID);
        GS.Store.save();
        return true;
      });
    },

    enrollStudentByCode(student, courseCode) {
      return GS.UIUtils.measureOp(() => {
        if (!student || student.role !== "student") {
          throw new Error("Only students can join courses via code.");
        }
        const code = (courseCode || "").trim().toUpperCase();
        if (!code) throw new Error("Please enter a unique course code.");

        const db = GS.Store.getState();
        const course = db.courses.find((c) => c.courseCode.toUpperCase() === code);
        if (!course) throw new Error(`No course found with code "${code}".`);

        const exists = db.enrollments.some(
          (e) => e.studentID === student.userID && e.courseID === course.courseID
        );
        if (exists) throw new Error(`You are already enrolled in ${course.courseCode}.`);

        const enrollment = new GS.Entities.Enrollment({
          enrollmentID: GS.Store.nextId("enrollments"),
          studentID: student.userID,
          courseID: course.courseID,
          teamID: null,
        });
        db.enrollments.push(enrollment);
        GS.Store.save();
        return { enrollment, course };
      });
    },

    instructorEnrollStudent(instructor, courseID, studentIdentifier) {
      return GS.UIUtils.measureOp(() => {
        if (!instructor || instructor.role !== "instructor") {
          throw new Error("Forbidden: Instructor role required.");
        }
        const ident = (studentIdentifier || "").trim().toLowerCase();
        if (!ident) throw new Error("Enter a student username, email, or student number.");

        const db = GS.Store.getState();
        const course = db.courses.find((c) => c.courseID === courseID && c.instructorID === instructor.userID);
        if (!course) throw new Error("Course not found.");

        const student = db.users.find(
          (u) =>
            u.role === "student" &&
            (u.username.toLowerCase() === ident ||
              u.email.toLowerCase() === ident ||
              (u.studentNumber || "").toLowerCase() === ident)
        );
        if (!student) throw new Error(`No student found matching "${studentIdentifier}".`);

        if (db.enrollments.some((e) => e.studentID === student.userID && e.courseID === courseID)) {
          throw new Error(`${student.name} is already enrolled in ${course.courseCode}.`);
        }

        const enrollment = new GS.Entities.Enrollment({
          enrollmentID: GS.Store.nextId("enrollments"),
          studentID: student.userID,
          courseID,
          teamID: null,
        });
        db.enrollments.push(enrollment);
        GS.Store.save();
        return { enrollment, student, course };
      });
    },

    listInstructorCourses(instructor) {
      const db = GS.Store.getState();
      return db.courses
        .filter((c) => c.instructorID === instructor.userID)
        .map((c) => {
          const enrolled = db.enrollments
            .filter((e) => e.courseID === c.courseID)
            .map((e) => {
              const u = db.users.find((x) => x.userID === e.studentID);
              const profRaw = db.studentProfiles.find((p) => p.studentID === e.studentID);
              const prof = profRaw ? new GS.Entities.StudentProfile(profRaw) : null;
              return {
                enrollmentID: e.enrollmentID,
                studentID: e.studentID,
                teamID: e.teamID,
                name: u ? u.name : "Unknown",
                username: u ? u.username : "",
                email: u ? u.email : "",
                studentNumber: u ? u.studentNumber : "",
                hasProfile: Boolean(prof),
                profileTotalScore: prof ? prof.totalScore() : 0,
              };
            })
            .sort((a, b) => a.name.localeCompare(b.name));

          const teams = db.teams
            .filter((t) => t.courseID === c.courseID)
            .map((t) => ({
              ...t,
              members: enrolled.filter((e) => e.teamID === t.teamID),
            }));

          return {
            ...c,
            enrolledStudents: enrolled,
            studentCount: enrolled.length,
            profileReadyCount: enrolled.filter((e) => e.hasProfile).length,
            teams,
          };
        });
    },

    listStudentCourses(student) {
      const db = GS.Store.getState();
      return db.enrollments
        .filter((e) => e.studentID === student.userID)
        .map((e) => {
          const c = db.courses.find((x) => x.courseID === e.courseID);
          const inst = db.users.find((u) => u.userID === c.instructorID);
          const courseEnrollments = db.enrollments.filter((x) => x.courseID === c.courseID);
          const readyCount = courseEnrollments.filter((x) =>
            db.studentProfiles.some((p) => p.studentID === x.studentID)
          ).length;

          let teamDetails = null;
          if (e.teamID) {
            const team = db.teams.find((t) => t.teamID === e.teamID);
            if (team) {
              const members = db.enrollments
                .filter((x) => x.teamID === team.teamID)
                .map((x) => {
                  const u = db.users.find((uu) => uu.userID === x.studentID);
                  const p = db.studentProfiles.find((pp) => pp.studentID === x.studentID);
                  return {
                    userID: u.userID,
                    name: u.name,
                    email: u.email,
                    studentNumber: u.studentNumber,
                    skillTags: p ? p.skillTags : "",
                    availabilitySummary: p ? p.availabilitySummary : "",
                    workStyleSummary: p ? p.workStyleSummary : "",
                  };
                })
                .sort((a, b) => a.name.localeCompare(b.name));
              teamDetails = { ...team, members };
            }
          }

          return {
            ...c,
            instructorName: inst ? inst.name : "Instructor",
            enrollmentID: e.enrollmentID,
            teamID: e.teamID,
            courseStudentCount: courseEnrollments.length,
            courseProfileReadyCount: readyCount,
            team: teamDetails,
          };
        });
    },
  };
})(window);
