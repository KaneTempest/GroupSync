/**
 * Client-side localStorage persistence engine with automatic ITEC 4010 seeding & Reset Demo.
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});

  let _state = null;

  GS.Store = {
    init() {
      const raw = localStorage.getItem(GS.Constants.STORAGE_KEY);
      if (raw) {
        try {
          _state = JSON.parse(raw);
          if (_state && Array.isArray(_state.users) && Array.isArray(_state.courses)) {
            return _state;
          }
        } catch (_) {
          // Fall through to fresh seed if corrupted
        }
      }
      return this.resetToSeed();
    },

    getState() {
      if (!_state) this.init();
      return _state;
    },

    save() {
      if (_state) {
        localStorage.setItem(GS.Constants.STORAGE_KEY, JSON.stringify(_state));
      }
    },

    replaceState(newState) {
      _state = newState;
      this.save();
    },

    nextId(collectionName) {
      const state = this.getState();
      if (!state.counters[collectionName]) state.counters[collectionName] = 1;
      const id = state.counters[collectionName];
      state.counters[collectionName] += 1;
      return id;
    },

    resetToSeed() {
      _state = GS.Data.createSeedDatabase();
      this.save();

      // Run real MatchingController on ITEC4010A (courseID = 1) so teams, scores & emails are genuine
      const matchRes = GS.Controllers.MatchingController.generateTeamsInternal(1, true);
      if (matchRes && matchRes.teams && matchRes.teams.length > 0) {
        const now = new Date().toISOString();
        matchRes.teams.forEach((team) => {
          const m = team.members;
          const samples = [
            { info: "Draft Domain Model & EBC Architecture Diagram", due: "2026-11-28", status: "Completed", assignee: m[0].studentID },
            { info: "Build Student Profile 9-Question Form & Match Score Ring", due: "2026-11-30", status: "Completed", assignee: m[1].studentID },
            { info: "Implement Team Task Board & Status Persistence", due: "2026-12-02", status: "In Progress", assignee: m[2].studentID },
            { info: "Prepare Final Demo Script & Usability Walkthrough", due: "2026-12-05", status: "To Do", assignee: m[3 % m.length].studentID },
            { info: "Verify RBAC Security Controls (NFR3) & Login Logs", due: "2026-12-06", status: "Completed", assignee: m[0].studentID },
          ];
          samples.forEach((s) => {
            _state.tasks.push({
              taskID: this.nextId("tasks"),
              teamID: team.teamID,
              assignedStudentID: s.assignee,
              createdByStudentID: m[0].studentID,
              taskInfo: s.info,
              dueDate: s.due,
              completionStatus: s.status,
              createdAt: now,
              updatedAt: now,
            });
          });
        });

        // Seed 1 sample confidential IssueReport on Team 2 for Instructor review
        if (matchRes.teams.length >= 2) {
          const t2 = matchRes.teams[1];
          _state.issueReports.push({
            issueID: this.nextId("issueReports"),
            teamID: t2.teamID,
            studentID: t2.members[0].studentID,
            description: "Scheduling overlap for Thursday sprint review has been difficult; requesting instructor guidance on adjusting our weekly check-in milestone.",
            status: "Open",
            createdAt: now,
          });
        }
        this.save();
      }
      return _state;
    },
  };
})(window);
