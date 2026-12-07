/**
 * <<boundary>> InstructorUI (Deliverable 2 DDR 1).
 * Implements FR2 (Course CRUD), FR3 (Enroll), FR5/FR6 (Generate Balanced Teams & Scores),
 * FR9 (Stacked + Comparative Contribution Charts), FR10 (Issue Triage), NFR4/NFR7/NFR8 (Audit Logs & JSON Backups).
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Boundaries = GS.Boundaries || {};

  const InstructorUI = {
    user: null,
    activeTab: "courses",
    courses: [],
    contributions: [],
    issues: [],
    logs: [],
    notifications: [],
    backups: [],

    mount(user) {
      this.user = user;
      this.activeTab = "courses";
      this.refreshData();
      this.render();
    },

    refreshData() {
      this.courses = GS.Controllers.CourseController.listInstructorCourses(this.user);
      this.contributions = GS.Controllers.CollaborationController.getContributionCharts(this.user);
      this.issues = GS.Controllers.CollaborationController.getIssueReports(this.user);
      this.logs = GS.Controllers.AuthenticateController.getLoginLogs(this.user);
      this.notifications = GS.Controllers.MatchingController.getNotifications(this.user);
      this.backups = GS.Store.getState().backups || [];
    },

    render() {
      const el = document.getElementById("instructor-view");
      const esc = GS.UIUtils.escapeHtml;
      const openIssues = this.issues.filter((i) => i.status !== "Resolved").length;

      el.innerHTML = `
        <div class="tabs">
          <button class="tab-btn ${this.activeTab === "courses" ? "active" : ""}" data-tab="courses">Course Manager &amp; Matching</button>
          <button class="tab-btn ${this.activeTab === "charts" ? "active" : ""}" data-tab="charts">Contribution Charts (FR9)</button>
          <button class="tab-btn ${this.activeTab === "issues" ? "active" : ""}" data-tab="issues">Issue Reports ${openIssues ? `(${openIssues})` : ""}</button>
          <button class="tab-btn ${this.activeTab === "system" ? "active" : ""}" data-tab="system">Security, Emails &amp; Backups</button>
        </div>
        <div id="instructor-tab-body"></div>
      `;

      el.querySelectorAll(".tab-btn").forEach((btn) => {
        btn.onclick = () => {
          this.activeTab = btn.dataset.tab;
          this.render();
        };
      });

      const body = el.querySelector("#instructor-tab-body");
      if (this.activeTab === "courses") this._renderCourses(body, esc);
      else if (this.activeTab === "charts") this._renderCharts(body, esc);
      else if (this.activeTab === "issues") this._renderIssues(body, esc);
      else if (this.activeTab === "system") this._renderSystem(body, esc);
    },

    _renderCourses(container, esc) {
      const coursesHtml = this.courses.map((c) => {
        const teamsHtml = c.teams.length
          ? `<div class="grid-2" style="margin-top:14px;">
              ${c.teams.map((t) => `
                <div class="stat-box" style="background:#fff;">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <strong>${esc(t.teamName)}</strong>
                    <span class="pill pill-success">Match Score: ${t.matchScore}/100</span>
                  </div>
                  <ul style="margin:0; padding-left:18px; font-size:0.86rem;">
                    ${t.members.map((m) => `<li>${esc(m.name)} <span style="color:var(--text-muted);">(${esc(m.studentNumber)}, ${m.profileTotalScore}/45 pts)</span></li>`).join("")}
                  </ul>
                </div>
              `).join("")}
            </div>`
          : `<div class="alert alert-info" style="margin-top:12px;">No teams generated yet. Click <strong>Generate Matching Teams</strong> to form balanced teams (${c.minTeamSize}&ndash;${c.maxTeamSize} members).</div>`;

        return `
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">${esc(c.courseName)}</h3>
                <p class="card-subtitle">
                  Unique Code: <strong><code>${esc(c.courseCode)}</code></strong> &middot;
                  Team Size: <strong>${c.minTeamSize}&ndash;${c.maxTeamSize}</strong> &middot;
                  Enrolled: <strong>${c.studentCount}</strong> (${c.profileReadyCount} profiles ready)
                </p>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button class="btn btn-primary btn-sm match-course-btn" data-course-id="${c.courseID}">Generate Matching Teams (FR5)</button>
                <button class="btn btn-danger btn-sm del-course-btn" data-course-id="${c.courseID}">Delete Course</button>
              </div>
            </div>

            <form class="enroll-form" data-course-id="${c.courseID}" style="display:flex; gap:8px; max-width:460px; margin-bottom:12px;">
              <input class="form-control enroll-input" placeholder="Enroll student by username or student # (e.g., ctremblay)" required />
              <button type="submit" class="btn btn-outline btn-sm">Enroll</button>
            </form>

            ${teamsHtml}

            <details style="margin-top:12px;">
              <summary style="cursor:pointer; font-size:0.85rem; font-weight:600; color:var(--text-muted);">View Enrolled Roster (${c.studentCount})</summary>
              <div class="table-wrap" style="margin-top:8px;">
                <table>
                  <thead><tr><th>Name</th><th>Student #</th><th>Email</th><th>Profile</th><th>Team</th></tr></thead>
                  <tbody>
                    ${c.enrolledStudents.map((s) => `
                      <tr>
                        <td>${esc(s.name)}</td>
                        <td>${esc(s.studentNumber)}</td>
                        <td>${esc(s.email)}</td>
                        <td><span class="pill ${s.hasProfile ? "pill-success" : "pill-warning"}">${s.hasProfile ? `Ready (${s.profileTotalScore}/45)` : "Pending"}</span></td>
                        <td>${s.teamID ? `Team #${s.teamID}` : "Unassigned"}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </details>
          </div>
        `;
      }).join("");

      container.innerHTML = `
        <div class="card">
          <h3 class="card-title">Create New Course (FR2, BR2, BR3)</h3>
          <p class="card-subtitle" style="margin-bottom:12px;">Define course details and enforce team size boundaries.</p>
          <form id="create-course-form">
            <div class="form-row">
              <div class="form-group" style="grid-column:span 2;">
                <label class="form-label">Course Name</label>
                <input id="c-name" class="form-control" placeholder="e.g., ITEC 4020 A - Capstone Project" required />
              </div>
              <div class="form-group">
                <label class="form-label">Unique Course Code (optional)</label>
                <input id="c-code" class="form-control" placeholder="e.g., ITEC4020A" />
              </div>
              <div class="form-group">
                <label class="form-label">Min Team Size</label>
                <input id="c-min" type="number" class="form-control" value="3" min="2" max="10" required />
              </div>
              <div class="form-group">
                <label class="form-label">Max Team Size</label>
                <input id="c-max" type="number" class="form-control" value="4" min="2" max="12" required />
              </div>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">+ Create Course</button>
          </form>
        </div>
        ${coursesHtml || `<div class="card empty-state">No courses created yet.</div>`}
      `;

      container.querySelector("#create-course-form").onsubmit = (e) => {
        e.preventDefault();
        try {
          const course = GS.Controllers.CourseController.createCourse(this.user, {
            courseName: container.querySelector("#c-name").value,
            courseCode: container.querySelector("#c-code").value,
            minTeamSize: Number(container.querySelector("#c-min").value),
            maxTeamSize: Number(container.querySelector("#c-max").value),
          });
          GS.UIUtils.showToast(`Created ${course.courseCode}!`, "success");
          this.refreshData();
          this.render();
        } catch (err) {
          GS.UIUtils.showToast(err.message, "error");
        }
      };

      container.querySelectorAll(".match-course-btn").forEach((btn) => {
        btn.onclick = () => {
          try {
            const res = GS.Controllers.MatchingController.generateTeams(this.user, Number(btn.dataset.courseId));
            GS.UIUtils.showToast(
              `Generated ${res.teams.length} balanced teams in ${res.elapsedMs} ms (NFR1 < 60s). Dispatched ${res.notificationsSent} match emails.`,
              "success"
            );
            this.refreshData();
            this.render();
          } catch (err) {
            GS.UIUtils.showToast(err.message, "error");
          }
        };
      });

      container.querySelectorAll(".del-course-btn").forEach((btn) => {
        btn.onclick = () => {
          if (!confirm("Delete this course along with its teams and tasks?")) return;
          try {
            GS.Controllers.CourseController.deleteCourse(this.user, Number(btn.dataset.courseId));
            GS.UIUtils.showToast("Course deleted.", "success");
            this.refreshData();
            this.render();
          } catch (err) {
            GS.UIUtils.showToast(err.message, "error");
          }
        };
      });

      container.querySelectorAll(".enroll-form").forEach((form) => {
        form.onsubmit = (e) => {
          e.preventDefault();
          const ident = form.querySelector(".enroll-input").value;
          try {
            const res = GS.Controllers.CourseController.instructorEnrollStudent(
              this.user,
              Number(form.dataset.courseId),
              ident
            );
            GS.UIUtils.showToast(`Enrolled ${res.student.name} into ${res.course.courseCode}!`, "success");
            this.refreshData();
            this.render();
          } catch (err) {
            GS.UIUtils.showToast(err.message, "error");
          }
        };
      });
    },

    _renderCharts(container, esc) {
      if (!this.contributions.length) {
        container.innerHTML = `<div class="card empty-state">No courses available for contribution monitoring.</div>`;
        return;
      }

      container.innerHTML = this.contributions.map((course) => {
        const teamsHtml = course.teams.length
          ? course.teams.map((t) => {
              const maxCompleted = Math.max(1, ...t.members.map((m) => m.completed));
              return `
                <div class="stat-box" style="background:#fff; margin-bottom:16px;">
                  <div class="card-header" style="margin-bottom:10px;">
                    <div>
                      <strong>${esc(t.teamName)}</strong>
                      <span class="pill pill-info" style="margin-left:6px;">Match Score: ${t.matchScore}/100</span>
                    </div>
                    <span class="pill pill-success">${t.teamCompletedTasks}/${t.teamTotalTasks} Completed (${t.teamCompletionRate}%)</span>
                  </div>

                  <!-- Stacked Per-Member Task Bars -->
                  ${t.members.map((m) => {
                    const tot = m.totalTasks || 1;
                    const wComp = m.totalTasks ? Math.round((m.completed / tot) * 100) : 0;
                    const wProg = m.totalTasks ? Math.round((m.inProgress / tot) * 100) : 0;
                    const wTodo = m.totalTasks ? Math.max(0, 100 - wComp - wProg) : 0;
                    return `
                      <div style="margin-bottom:12px;">
                        <div style="display:flex; justify-content:space-between; font-size:0.86rem; margin-bottom:4px; gap:8px; flex-wrap:wrap;">
                          <span><strong>${esc(m.name)}</strong> (${esc(m.studentNumber)})</span>
                          <span>
                            <strong style="color:var(--success)">${m.completed} Done</strong> &middot;
                            <span style="color:var(--info)">${m.inProgress} In Progress</span> &middot;
                            <span style="color:var(--text-muted)">${m.toDo} To Do</span> &middot;
                            <strong>Share: ${m.contributionShare}%</strong>
                          </span>
                        </div>
                        <div class="bar-track">
                          <div class="bar-completed" style="width:${wComp}%"></div>
                          <div class="bar-progress" style="width:${wProg}%"></div>
                          <div class="bar-todo" style="width:${wTodo}%"></div>
                        </div>
                      </div>
                    `;
                  }).join("")}

                  <!-- Comparative Completed Tasks Bar Chart -->
                  <div style="font-size:0.8rem; font-weight:600; color:var(--text-muted); margin-top:14px;">Comparative Completed Tasks per Member</div>
                  <div class="compare-chart">
                    ${t.members.map((m) => {
                      const pct = Math.round((m.completed / maxCompleted) * 100);
                      const firstName = m.name.split(" ")[0];
                      return `
                        <div class="compare-col" title="${esc(m.name)}: ${m.completed} completed tasks (${m.contributionShare}% share)">
                          <div class="compare-val">${m.completed}</div>
                          <div class="compare-bar-wrap">
                            <div class="compare-bar" style="height:${Math.max(8, pct)}%;"></div>
                          </div>
                          <div class="compare-name">${esc(firstName)}</div>
                        </div>
                      `;
                    }).join("")}
                  </div>
                </div>
              `;
            }).join("")
          : `<div class="empty-state">No teams generated in this course yet.</div>`;

        return `
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">${esc(course.courseName)} (${esc(course.courseCode)})</h3>
                <p class="card-subtitle">Instructor-Only Contribution Charts (FR9, restricted by NFR3). Green = Completed, Blue = In Progress, Gray = To Do.</p>
              </div>
            </div>
            ${teamsHtml}
          </div>
        `;
      }).join("");
    },

    _renderIssues(container, esc) {
      const rows = this.issues.length
        ? this.issues.map((ir) => {
            const pill = ir.status === "Resolved" ? "pill-success" : ir.status === "Under Review" ? "pill-info" : "pill-warning";
            return `
              <tr>
                <td><strong>${esc(ir.courseCode)}</strong><br/><span style="color:var(--text-muted);">${esc(ir.teamName)}</span></td>
                <td>${esc(ir.studentName)}</td>
                <td>${esc(ir.description)}</td>
                <td><span class="pill ${pill}">${esc(ir.status)}</span></td>
                <td>
                  <select class="form-control issue-status-sel" data-issue-id="${ir.issueID}" style="width:auto; padding:5px 8px; font-size:0.82rem;">
                    ${GS.Constants.VALID_ISSUE_STATUSES.map((st) => `<option value="${st}" ${ir.status === st ? "selected" : ""}>${st}</option>`).join("")}
                  </select>
                </td>
              </tr>
            `;
          }).join("")
        : `<tr><td colspan="5" class="empty-state">No team issues reported yet.</td></tr>`;

      container.innerHTML = `
        <div class="card">
          <h3 class="card-title">Student Team Issue Reports (FR10 &middot; Instructor-Only per NFR3)</h3>
          <p class="card-subtitle" style="margin-bottom:14px;">Review confidential team escalations and track resolution status.</p>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Course / Team</th><th>Reported By</th><th>Description</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>
      `;

      container.querySelectorAll(".issue-status-sel").forEach((sel) => {
        sel.onchange = () => {
          try {
            GS.Controllers.CollaborationController.updateIssueStatus(
              this.user,
              Number(sel.dataset.issueId),
              sel.value
            );
            GS.UIUtils.showToast(`Issue #${sel.dataset.issueId} marked as ${sel.value}`, "success");
            this.refreshData();
            this.render();
          } catch (err) {
            GS.UIUtils.showToast(err.message, "error");
          }
        };
      });
    },

    _renderSystem(container, esc) {
      container.innerHTML = `
        <div class="grid-2">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">System Health &amp; JSON Backups (NFR7, NFR8)</h3>
                <p class="card-subtitle">Status: <span class="pill pill-success">Healthy</span> &middot; Storage: <code>localStorage</code></p>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button id="download-backup-btn" class="btn btn-secondary btn-sm">Download Backup</button>
                <label class="btn btn-outline btn-sm" style="margin:0; cursor:pointer;">
                  Restore JSON
                  <input id="restore-backup-input" type="file" accept=".json" style="display:none;" />
                </label>
              </div>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Backup Snapshot</th><th>Size</th><th>Exported</th></tr></thead>
                <tbody>
                  ${this.backups.length
                    ? this.backups.map((b) => `<tr><td><code>${esc(b.filename)}</code></td><td>${(b.sizeBytes / 1024).toFixed(1)} KB</td><td>${esc(GS.UIUtils.formatTime(b.createdAt))}</td></tr>`).join("")
                    : `<tr><td colspan="3" class="empty-state">No backups exported yet. Click "Download Backup".</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <h3 class="card-title">Simulated Match Email Outbox (FR7)</h3>
            <p class="card-subtitle" style="margin-bottom:10px;">Recent notifications dispatched when teams are matched.</p>
            <div style="max-height:260px; overflow-y:auto;">
              ${this.notifications.slice(0, 15).map((n) => `
                <div style="padding:8px 0; border-bottom:1px solid #f1f5f9; font-size:0.84rem;">
                  <strong>${esc(n.recipientName)}</strong> (${esc(n.recipientEmail)}) &mdash;
                  <span class="pill pill-muted">${esc(n.courseCode)} / ${esc(n.teamName)}</span>
                  <div style="color:var(--text-muted); font-size:0.78rem;">${esc(n.subject)} &middot; ${esc(GS.UIUtils.formatTime(n.sentAt))}</div>
                </div>
              `).join("") || `<div class="empty-state">No match emails sent yet.</div>`}
            </div>
          </div>
        </div>

        <div class="card">
          <h3 class="card-title">SSO Login Attempt Audit Log (NFR4)</h3>
          <p class="card-subtitle" style="margin-bottom:12px;">Every successful and failed authentication attempt is recorded for auditing.</p>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Time</th><th>Username Attempted</th><th>Role</th><th>Outcome</th><th>Reason</th></tr></thead>
              <tbody>
                ${this.logs.map((l) => `
                  <tr>
                    <td>${esc(GS.UIUtils.formatTime(l.attemptedAt))}</td>
                    <td><code>${esc(l.usernameAttempted)}</code></td>
                    <td>${esc(l.role || "—")}</td>
                    <td><span class="pill ${l.success ? "pill-success" : "pill-danger"}">${l.success ? "Success" : "Denied"}</span></td>
                    <td>${esc(l.reason)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;

      container.querySelector("#download-backup-btn").onclick = () => {
        const rec = GS.Services.BackupService.createAndDownloadBackup();
        GS.UIUtils.showToast(`Downloaded backup: ${rec.filename}`, "success");
        this.refreshData();
        this.render();
      };

      container.querySelector("#restore-backup-input").onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            GS.Services.BackupService.restoreFromJSONText(reader.result);
            GS.UIUtils.showToast("Database restored from JSON backup!", "success");
            this.refreshData();
            this.render();
          } catch (err) {
            GS.UIUtils.showToast(err.message, "error");
          }
        };
        reader.readAsText(file);
      };
    },
  };

  GS.Boundaries.InstructorUI = InstructorUI;
})(window);
