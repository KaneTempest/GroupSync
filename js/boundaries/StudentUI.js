/**
 * <<boundary>> StudentUI (Deliverable 2 DDR 1).
 * Implements FR3 (Join Course), FR4 (9-Q Profile), FR5/FR6 (Team & Match Score Ring),
 * FR7 (Email Inbox), FR8 (Team Tasks), FR10 (Confidential Issue Reporting), and NFR3 RBAC demo.
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Boundaries = GS.Boundaries || {};

  const StudentUI = {
    user: null,
    activeTab: "courses",
    courses: [],
    profile: null,
    notifications: [],
    selectedTeamID: null,
    tasks: [],

    mount(user) {
      this.user = user;
      this.activeTab = "courses";
      this.selectedTeamID = null;
      this.refreshData();
      this.render();
    },

    refreshData() {
      this.courses = GS.Controllers.CourseController.listStudentCourses(this.user);
      this.profile = GS.Controllers.MatchingController.getStudentProfile(this.user.userID);
      this.notifications = GS.Controllers.MatchingController.getNotifications(this.user);

      const matched = this.courses.filter((c) => c.team);
      if (!this.selectedTeamID && matched.length > 0) {
        this.selectedTeamID = matched[0].team.teamID;
      } else if (this.selectedTeamID && !matched.some((c) => c.team.teamID === this.selectedTeamID)) {
        this.selectedTeamID = matched.length > 0 ? matched[0].team.teamID : null;
      }

      this.tasks = this.selectedTeamID
        ? GS.Controllers.CollaborationController.getTeamTasks(this.user, this.selectedTeamID)
        : [];
    },

    render() {
      const el = document.getElementById("student-view");
      const esc = GS.UIUtils.escapeHtml;
      const emailCount = this.notifications.length ? ` (${this.notifications.length})` : "";
      const warningHtml = !this.profile
        ? `<div class="alert alert-warning"><strong>Action Needed (FR4):</strong> Your 9-question Student Profile is incomplete. Complete it in <strong>My Profile</strong> so GroupSync can match you into a balanced team.</div>`
        : "";

      el.innerHTML = `
        ${warningHtml}
        <div class="tabs">
          <button class="tab-btn ${this.activeTab === "courses" ? "active" : ""}" data-tab="courses">My Courses &amp; Teams</button>
          <button class="tab-btn ${this.activeTab === "profile" ? "active" : ""}" data-tab="profile">My Profile ${this.profile ? "&#10003;" : "(Incomplete)"}</button>
          <button class="tab-btn ${this.activeTab === "tasks" ? "active" : ""}" data-tab="tasks">Team Tasks</button>
          <button class="tab-btn ${this.activeTab === "issues" ? "active" : ""}" data-tab="issues">Report Team Issue</button>
          <button class="tab-btn ${this.activeTab === "emails" ? "active" : ""}" data-tab="emails">Email Inbox${emailCount}</button>
        </div>
        <div id="student-tab-body"></div>
      `;

      el.querySelectorAll(".tab-btn").forEach((btn) => {
        btn.onclick = () => {
          this.activeTab = btn.dataset.tab;
          this.render();
        };
      });

      const body = el.querySelector("#student-tab-body");
      if (this.activeTab === "courses") this._renderCourses(body, esc);
      else if (this.activeTab === "profile") this._renderProfile(body, esc);
      else if (this.activeTab === "tasks") this._renderTasks(body, esc);
      else if (this.activeTab === "issues") this._renderIssues(body, esc);
      else if (this.activeTab === "emails") this._renderEmails(body, esc);
    },

    _renderCourses(container, esc) {
      const cardsHtml = this.courses.length
        ? this.courses.map((c) => {
            const teamHtml = c.team
              ? this._teamCardHtml(c.team, esc)
              : `
                <div class="alert alert-info" style="margin-top: 12px;">
                  Not matched into a team yet. This course has <strong>${c.courseProfileReadyCount}/${c.courseStudentCount}</strong> profile-ready students (Team size: ${c.minTeamSize}&ndash;${c.maxTeamSize}).
                  <div style="margin-top: 10px;">
                    <button class="btn btn-primary btn-sm req-match-btn" data-course-id="${c.courseID}">Request Team Match (FR5)</button>
                  </div>
                </div>
              `;
            return `
              <div class="card">
                <div class="card-header">
                  <div>
                    <h3 class="card-title">${esc(c.courseName)}</h3>
                    <p class="card-subtitle">Code: <strong><code>${esc(c.courseCode)}</code></strong> &middot; Instructor: ${esc(c.instructorName)} &middot; Team Size: ${c.minTeamSize}&ndash;${c.maxTeamSize}</p>
                  </div>
                  <span class="pill ${c.team ? "pill-success" : "pill-warning"}">${c.team ? "Matched" : "Awaiting Match"}</span>
                </div>
                ${teamHtml}
              </div>
            `;
          }).join("")
        : `<div class="card empty-state">You are not enrolled in any courses yet. Join using a course code above (e.g., <strong>ITEC4010A</strong>).</div>`;

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Join a Course via Unique Code (FR3)</h3>
              <p class="card-subtitle">Enter the course code from your instructor (Try <code>ITEC4010A</code> or <code>ITEC3020B</code>).</p>
            </div>
            <button id="test-rbac-btn" class="btn btn-outline btn-sm" title="Verifies NFR3 security guard blocks student access to charts">Test NFR3 Guard</button>
          </div>
          <form id="join-course-form" style="display:flex; gap:10px; max-width:480px;">
            <input id="join-code-input" class="form-control" placeholder="Enter unique course code (e.g., ITEC4010A)" required />
            <button type="submit" class="btn btn-primary">Join Course</button>
          </form>
        </div>
        ${cardsHtml}
      `;

      container.querySelector("#test-rbac-btn").onclick = () => {
        try {
          GS.Controllers.CollaborationController.getContributionCharts(this.user);
        } catch (err) {
          GS.UIUtils.showToast(err.message, "error");
        }
      };

      container.querySelector("#join-course-form").onsubmit = (e) => {
        e.preventDefault();
        try {
          const res = GS.Controllers.CourseController.enrollStudentByCode(
            this.user,
            container.querySelector("#join-code-input").value
          );
          GS.UIUtils.showToast(`Enrolled in ${res.course.courseCode}!`, "success");
          this.refreshData();
          this.render();
        } catch (err) {
          GS.UIUtils.showToast(err.message, "error");
        }
      };

      container.querySelectorAll(".req-match-btn").forEach((btn) => {
        btn.onclick = () => {
          try {
            const res = GS.Controllers.MatchingController.generateTeams(this.user, Number(btn.dataset.courseId));
            GS.UIUtils.showToast(
              `Matched ${res.teams.length} balanced teams in ${res.elapsedMs} ms (NFR1 < 60s)! Sent ${res.notificationsSent} emails.`,
              "success"
            );
            this.refreshData();
            this.render();
          } catch (err) {
            GS.UIUtils.showToast(err.message, "error");
          }
        };
      });
    },

    _teamCardHtml(team, esc) {
      const score = team.matchScore;
      const deg = Math.round((score / 100) * 360);
      const ringColor = score >= 80 ? "#16a34a" : score >= 60 ? "#2563eb" : "#d97706";
      const bd = team.scoreBreakdown || {};

      const rows = (team.members || []).map((m) => `
        <tr>
          <td><strong>${esc(m.name)}</strong>${m.userID === this.user.userID ? ' <span class="pill pill-role">You</span>' : ""}</td>
          <td>${esc(m.email)}</td>
          <td>${esc(m.skillTags || "—")}</td>
          <td>${esc(m.availabilitySummary || "—")}</td>
        </tr>
      `).join("");

      return `
        <div class="match-hero">
          <div class="score-ring" style="background: conic-gradient(${ringColor} ${deg}deg, #e2e8f0 ${deg}deg);">
            <div class="score-ring-inner">
              <span>${score}</span>
              <small>/ 100</small>
            </div>
          </div>
          <div>
            <div style="font-weight:700; font-size:1.02rem;">${esc(team.teamName)} &middot; Match Score ${score}/100 (FR6)</div>
            <div style="font-size:0.85rem; color:var(--text-muted); margin-top:4px;">
              Balance: <strong>${bd.balance ?? "--"}%</strong> &middot;
              Availability Fit: <strong>${bd.availability ?? "--"}%</strong> &middot;
              Skills &amp; Work Style: <strong>${bd.skillAndStyle ?? "--"}%</strong>
            </div>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Teammate</th><th>Email</th><th>Skills</th><th>Availability</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `;
    },

    _renderProfile(container, esc) {
      const qBank = GS.Constants.QUESTION_BANK;
      const p = this.profile || {
        q_avail_1: 3, q_avail_2: 3, q_avail_3: 3,
        q_skill_1: 3, q_skill_2: 3, q_skill_3: 3,
        q_style_1: 3, q_style_2: 3, q_style_3: 3,
        skillTags: "", availabilitySummary: "", workStyleSummary: "",
      };

      const renderSection = (title, subtitle, items) => `
        <div class="card">
          <h3 class="card-title">${title}</h3>
          <p class="card-subtitle" style="margin-bottom:10px;">${subtitle} (1 = Low, 5 = High)</p>
          ${items.map((q) => `
            <div class="likert-item">
              <div class="likert-label">${esc(q.label)}</div>
              <div class="likert-scale">
                ${[1, 2, 3, 4, 5].map((n) => `
                  <input type="radio" id="${q.key}_${n}" name="${q.key}" value="${n}" ${Number(p[q.key]) === n ? "checked" : ""} />
                  <label for="${q.key}_${n}">${n}</label>
                `).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      `;

      container.innerHTML = `
        <form id="profile-form">
          <div class="grid-4" style="margin-bottom:16px;">
            <div class="stat-box"><div class="stat-value" id="live-avail">--/15</div><div class="stat-label">Availability</div></div>
            <div class="stat-box"><div class="stat-value" id="live-skill">--/15</div><div class="stat-label">Skill Set</div></div>
            <div class="stat-box"><div class="stat-value" id="live-style">--/15</div><div class="stat-label">Work Style</div></div>
            <div class="stat-box"><div class="stat-value" id="live-total" style="color:var(--york-red);">--/45</div><div class="stat-label">Total Profile Score</div></div>
          </div>

          ${renderSection("1. Availability (3 Questions)", "Aligns schedules across teammates", qBank.availability)}
          ${renderSection("2. Skill Set (3 Questions)", "Pairs complementary strengths into balanced teams", qBank.skill_set)}
          ${renderSection("3. Work Style (3 Questions)", "Captures pacing, coordination, and meeting preferences", qBank.work_style)}

          <div class="card">
            <h3 class="card-title">Optional Profile Summary</h3>
            <p class="card-subtitle" style="margin-bottom:12px;">Visible to your teammates once matched.</p>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Key Skills / Tools</label>
                <input id="prof-skills" class="form-control" value="${esc(p.skillTags)}" placeholder="e.g., Python, UML, Frontend, QA" />
              </div>
              <div class="form-group">
                <label class="form-label">Preferred Availability</label>
                <input id="prof-avail" class="form-control" value="${esc(p.availabilitySummary)}" placeholder="e.g., Weekday evenings & Sundays" />
              </div>
              <div class="form-group">
                <label class="form-label">Work Style Note</label>
                <input id="prof-style" class="form-control" value="${esc(p.workStyleSummary)}" placeholder="e.g., Structured weekly check-ins" />
              </div>
            </div>
            <button type="submit" class="btn btn-primary">Save Student Profile (FR4)</button>
          </div>
        </form>
      `;

      const form = container.querySelector("#profile-form");
      const updateLiveTotals = () => {
        const fd = new FormData(form);
        const av = Number(fd.get("q_avail_1")) + Number(fd.get("q_avail_2")) + Number(fd.get("q_avail_3"));
        const sk = Number(fd.get("q_skill_1")) + Number(fd.get("q_skill_2")) + Number(fd.get("q_skill_3"));
        const st = Number(fd.get("q_style_1")) + Number(fd.get("q_style_2")) + Number(fd.get("q_style_3"));
        container.querySelector("#live-avail").textContent = `${av}/15`;
        container.querySelector("#live-skill").textContent = `${sk}/15`;
        container.querySelector("#live-style").textContent = `${st}/15`;
        container.querySelector("#live-total").textContent = `${av + sk + st}/45`;
      };
      updateLiveTotals();
      form.addEventListener("change", updateLiveTotals);

      form.onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const payload = {
          skillTags: container.querySelector("#prof-skills").value,
          availabilitySummary: container.querySelector("#prof-avail").value,
          workStyleSummary: container.querySelector("#prof-style").value,
        };
        for (const [k, v] of fd.entries()) payload[k] = Number(v);
        try {
          GS.Controllers.MatchingController.saveStudentProfile(this.user, payload);
          GS.UIUtils.showToast("Student profile saved! Ready for team matching.", "success");
          this.refreshData();
          this.render();
        } catch (err) {
          GS.UIUtils.showToast(err.message, "error");
        }
      };
    },

    _renderTasks(container, esc) {
      const matched = this.courses.filter((c) => c.team);
      if (!matched.length) {
        container.innerHTML = `<div class="card empty-state">You must be matched to a team before creating or updating tasks.</div>`;
        return;
      }

      const activeCourse = matched.find((c) => c.team.teamID === this.selectedTeamID) || matched[0];
      const team = activeCourse.team;

      const rows = this.tasks.length
        ? this.tasks.map((t) => {
            const pill = t.completionStatus === "Completed" ? "pill-success" : t.completionStatus === "In Progress" ? "pill-info" : "pill-muted";
            return `
              <tr>
                <td><strong>${esc(t.taskInfo)}</strong></td>
                <td>${esc(t.assignedStudentName)}</td>
                <td>${esc(t.dueDate)}</td>
                <td><span class="pill ${pill}">${esc(t.completionStatus)}</span></td>
                <td>
                  <select class="form-control task-status-select" data-task-id="${t.taskID}" style="padding:5px 8px; font-size:0.82rem; width:auto;">
                    ${GS.Constants.VALID_TASK_STATUSES.map((st) => `<option value="${st}" ${t.completionStatus === st ? "selected" : ""}>${st}</option>`).join("")}
                  </select>
                </td>
              </tr>
            `;
          }).join("")
        : `<tr><td colspan="5" class="empty-state">No tasks created for this team yet.</td></tr>`;

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Team Task Board (FR8)</h3>
              <p class="card-subtitle">Status updates immediately sync to your Instructor's Contribution Charts (FR9).</p>
            </div>
            <select id="team-selector" class="form-control" style="width:auto;">
              ${matched.map((c) => `<option value="${c.team.teamID}" ${c.team.teamID === team.teamID ? "selected" : ""}>${esc(c.courseCode)} &mdash; ${esc(c.team.teamName)}</option>`).join("")}
            </select>
          </div>

          <form id="create-task-form" style="margin-bottom:18px; padding-bottom:16px; border-bottom:1px solid var(--border);">
            <div class="form-row">
              <div class="form-group" style="grid-column:span 2;">
                <label class="form-label">Task Description</label>
                <input id="task-info" class="form-control" placeholder="e.g., Complete sequence diagram walkthrough" required />
              </div>
              <div class="form-group">
                <label class="form-label">Assigned Member</label>
                <select id="task-assignee" class="form-control">
                  ${team.members.map((m) => `<option value="${m.userID}">${esc(m.name)}</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Due Date</label>
                <input id="task-due" type="date" class="form-control" value="2026-12-08" required />
              </div>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">+ Create Task</button>
          </form>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Task</th><th>Assigned To</th><th>Due Date</th><th>Status</th><th>Update</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>
      `;

      container.querySelector("#team-selector").onchange = (e) => {
        this.selectedTeamID = Number(e.target.value);
        this.refreshData();
        this.render();
      };

      container.querySelector("#create-task-form").onsubmit = (e) => {
        e.preventDefault();
        try {
          GS.Controllers.CollaborationController.createTask(this.user, {
            teamID: team.teamID,
            taskInfo: container.querySelector("#task-info").value,
            assignedStudentID: Number(container.querySelector("#task-assignee").value),
            dueDate: container.querySelector("#task-due").value,
            completionStatus: "To Do",
          });
          GS.UIUtils.showToast("Task added to team board!", "success");
          this.refreshData();
          this.render();
        } catch (err) {
          GS.UIUtils.showToast(err.message, "error");
        }
      };

      container.querySelectorAll(".task-status-select").forEach((sel) => {
        sel.onchange = () => {
          try {
            GS.Controllers.CollaborationController.updateTaskStatus(
              this.user,
              Number(sel.dataset.taskId),
              sel.value
            );
            GS.UIUtils.showToast(`Task updated to "${sel.value}"`, "success");
            this.refreshData();
            this.render();
          } catch (err) {
            GS.UIUtils.showToast(err.message, "error");
          }
        };
      });
    },

    _renderIssues(container, esc) {
      const matched = this.courses.filter((c) => c.team);
      if (!matched.length) {
        container.innerHTML = `<div class="card empty-state">Join a course and be matched into a team before reporting a team issue.</div>`;
        return;
      }

      container.innerHTML = `
        <div class="card" style="max-width:680px;">
          <h3 class="card-title">Report a Team Issue to Instructor (FR10)</h3>
          <p class="card-subtitle" style="margin-bottom:14px;">
            Reports are routed confidentially to your course Instructor. Per security policy (NFR3), students cannot view submitted issue reports or contribution charts.
          </p>
          <form id="issue-form">
            <div class="form-group">
              <label class="form-label">Select Course &amp; Team</label>
              <select id="issue-team" class="form-control">
                ${matched.map((c) => `<option value="${c.team.teamID}">${esc(c.courseCode)} &mdash; ${esc(c.team.teamName)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Issue Description</label>
              <textarea id="issue-desc" rows="4" class="form-control" placeholder="Describe scheduling conflicts, communication gaps, or workload concerns..." required minlength="10"></textarea>
            </div>
            <button type="submit" class="btn btn-primary">Submit Confidential Issue Report</button>
          </form>
        </div>
      `;

      container.querySelector("#issue-form").onsubmit = (e) => {
        e.preventDefault();
        try {
          GS.Controllers.CollaborationController.submitIssueReport(this.user, {
            teamID: Number(container.querySelector("#issue-team").value),
            description: container.querySelector("#issue-desc").value,
          });
          container.querySelector("#issue-desc").value = "";
          GS.UIUtils.showToast("Issue report submitted confidentially to your Instructor.", "success");
        } catch (err) {
          GS.UIUtils.showToast(err.message, "error");
        }
      };
    },

    _renderEmails(container, esc) {
      const items = this.notifications.length
        ? this.notifications.map((n) => `
            <div class="email-card">
              <div style="display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap;">
                <strong>${esc(n.subject)}</strong>
                <span class="pill pill-muted">${esc(GS.UIUtils.formatTime(n.sentAt))}</span>
              </div>
              <div style="font-size:0.8rem; color:var(--text-muted); margin-top:2px;">To: ${esc(n.recipientEmail)}</div>
              <div class="email-body">${esc(n.body)}</div>
            </div>
          `).join("")
        : `<div class="empty-state">No match notification emails received yet.</div>`;

      container.innerHTML = `
        <div class="card">
          <h3 class="card-title">Simulated Email Inbox (FR7)</h3>
          <p class="card-subtitle" style="margin-bottom:14px;">Automated emails sent whenever GroupSync matches you into a course team.</p>
          ${items}
        </div>
      `;
    },
  };

  GS.Boundaries.StudentUI = StudentUI;
})(window);
