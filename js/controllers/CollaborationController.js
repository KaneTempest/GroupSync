/**
 * <<control>> CollaborationController (Deliverable 2 DDR 1).
 * Handles Team Tasks (FR8), Instructor Contribution Charts (FR9), Confidential Issue Reports (FR10),
 * and strict RBAC enforcement preventing students from accessing charts or reports (NFR3).
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Controllers = GS.Controllers || {};

  function studentInTeam(studentID, teamID) {
    return GS.Store.getState().enrollments.some(
      (e) => e.studentID === studentID && e.teamID === teamID
    );
  }

  GS.Controllers.CollaborationController = {
    getTeamTasks(user, teamID) {
      const db = GS.Store.getState();
      if (user.role === "student") {
        if (!studentInTeam(user.userID, teamID)) {
          throw new Error("Forbidden: You can only view tasks for your own team.");
        }
      } else {
        const team = db.teams.find((t) => t.teamID === teamID);
        const course = team ? db.courses.find((c) => c.courseID === team.courseID) : null;
        if (!course || course.instructorID !== user.userID) {
          throw new Error("Forbidden: Team does not belong to your courses.");
        }
      }

      const order = { "In Progress": 1, "To Do": 2, "Completed": 3 };
      return db.tasks
        .filter((t) => t.teamID === teamID)
        .map((t) => {
          const assignee = db.users.find((u) => u.userID === t.assignedStudentID);
          return { ...t, assignedStudentName: assignee ? assignee.name : "Unassigned" };
        })
        .sort((a, b) => (order[a.completionStatus] - order[b.completionStatus]) || a.dueDate.localeCompare(b.dueDate));
    },

    createTask(student, { teamID, taskInfo, dueDate, assignedStudentID, completionStatus = "To Do" }) {
      return GS.UIUtils.measureOp(() => {
        if (!student || student.role !== "student") {
          throw new Error("Only students can create team tasks.");
        }
        const info = (taskInfo || "").trim();
        const due = (dueDate || "").trim();
        if (!info || !due) throw new Error("Task description and due date are required.");
        if (!GS.Constants.VALID_TASK_STATUSES.includes(completionStatus)) {
          throw new Error("Invalid task status.");
        }
        if (!studentInTeam(student.userID, teamID)) {
          throw new Error("Forbidden: You are not a member of this team.");
        }
        if (!studentInTeam(Number(assignedStudentID), teamID)) {
          throw new Error("Assigned member must belong to your team.");
        }

        const task = new GS.Entities.Task({
          taskID: GS.Store.nextId("tasks"),
          teamID,
          assignedStudentID: Number(assignedStudentID),
          createdByStudentID: student.userID,
          taskInfo: info,
          dueDate: due,
          completionStatus,
        });
        GS.Store.getState().tasks.push(task);
        GS.Store.save();
        return task;
      });
    },

    updateTaskStatus(user, taskID, newStatus) {
      return GS.UIUtils.measureOp(() => {
        if (!GS.Constants.VALID_TASK_STATUSES.includes(newStatus)) {
          throw new Error("Invalid task status.");
        }
        const db = GS.Store.getState();
        const task = db.tasks.find((t) => t.taskID === taskID);
        if (!task) throw new Error("Task not found.");
        if (user.role === "student" && !studentInTeam(user.userID, task.teamID)) {
          throw new Error("Forbidden: You can only update tasks in your own team.");
        }
        task.completionStatus = newStatus;
        task.updatedAt = new Date().toISOString();
        GS.Store.save();
        return task;
      });
    },

    getContributionCharts(user) {
      return GS.UIUtils.measureOp(() => {
        if (!user || user.role !== "instructor") {
          throw new Error("Access Denied (NFR3): Students are blocked from viewing contribution charts.");
        }

        const db = GS.Store.getState();
        const myCourses = db.courses.filter((c) => c.instructorID === user.userID);

        return myCourses.map((course) => {
          const teams = db.teams
            .filter((t) => t.courseID === course.courseID)
            .map((team) => {
              const memberEnrollments = db.enrollments.filter((e) => e.teamID === team.teamID);
              let teamCompleted = 0;
              let teamTotal = 0;

              const members = memberEnrollments
                .map((e) => {
                  const u = db.users.find((x) => x.userID === e.studentID);
                  const memberTasks = db.tasks.filter(
                    (tk) => tk.teamID === team.teamID && tk.assignedStudentID === e.studentID
                  );
                  const total = memberTasks.length;
                  const completed = memberTasks.filter((tk) => tk.completionStatus === "Completed").length;
                  const inProgress = memberTasks.filter((tk) => tk.completionStatus === "In Progress").length;
                  const toDo = memberTasks.filter((tk) => tk.completionStatus === "To Do").length;
                  teamCompleted += completed;
                  teamTotal += total;

                  return {
                    studentID: u.userID,
                    name: u.name,
                    studentNumber: u.studentNumber,
                    totalTasks: total,
                    completed,
                    inProgress,
                    toDo,
                    completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
                  };
                })
                .sort((a, b) => a.name.localeCompare(b.name));

              members.forEach((m) => {
                m.contributionShare = teamCompleted > 0 ? Math.round((m.completed / teamCompleted) * 100) : 0;
              });

              return {
                teamID: team.teamID,
                teamName: team.teamName,
                matchScore: team.matchScore,
                teamTotalTasks: teamTotal,
                teamCompletedTasks: teamCompleted,
                teamCompletionRate: teamTotal > 0 ? Math.round((teamCompleted / teamTotal) * 100) : 0,
                members,
              };
            });

          return {
            courseID: course.courseID,
            courseCode: course.courseCode,
            courseName: course.courseName,
            teams,
          };
        });
      });
    },

    submitIssueReport(student, { teamID, description }) {
      return GS.UIUtils.measureOp(() => {
        if (!student || student.role !== "student") {
          throw new Error("Only students can submit team issue reports.");
        }
        const desc = (description || "").trim();
        if (desc.length < 10) {
          throw new Error("Please describe the team issue in at least 10 characters.");
        }
        if (!studentInTeam(student.userID, teamID)) {
          throw new Error("Forbidden: You can only report issues for your own team.");
        }

        const report = new GS.Entities.IssueReport({
          issueID: GS.Store.nextId("issueReports"),
          teamID,
          studentID: student.userID,
          description: desc,
          status: "Open",
        });
        GS.Store.getState().issueReports.unshift(report);
        GS.Store.save();
        return report;
      });
    },

    getIssueReports(user) {
      return GS.UIUtils.measureOp(() => {
        if (!user || user.role !== "instructor") {
          throw new Error("Access Denied (NFR3): Students are blocked from viewing team issue reports.");
        }
        const db = GS.Store.getState();
        const myCourseIDs = db.courses
          .filter((c) => c.instructorID === user.userID)
          .map((c) => c.courseID);

        return db.issueReports
          .map((ir) => {
            const team = db.teams.find((t) => t.teamID === ir.teamID);
            const course = team ? db.courses.find((c) => c.courseID === team.courseID) : null;
            const stu = db.users.find((u) => u.userID === ir.studentID);
            return {
              ...ir,
              courseID: course ? course.courseID : null,
              courseCode: course ? course.courseCode : "",
              courseName: course ? course.courseName : "",
              teamName: team ? team.teamName : "",
              studentName: stu ? stu.name : "Student",
            };
          })
          .filter((ir) => myCourseIDs.includes(ir.courseID));
      });
    },

    updateIssueStatus(user, issueID, newStatus) {
      return GS.UIUtils.measureOp(() => {
        if (!user || user.role !== "instructor") {
          throw new Error("Forbidden (NFR3): Only instructors can update issue statuses.");
        }
        if (!GS.Constants.VALID_ISSUE_STATUSES.includes(newStatus)) {
          throw new Error("Invalid issue status.");
        }
        const report = GS.Store.getState().issueReports.find((ir) => ir.issueID === issueID);
        if (!report) throw new Error("Issue report not found.");
        report.status = newStatus;
        GS.Store.save();
        return report;
      });
    },
  };
})(window);
