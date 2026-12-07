/**
 * Main GroupSync bootstrap: initializes localStorage seed data,
 * wires Quick Account Switcher + Reset Demo, and routes between EBC boundaries.
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});

  const App = {
    init() {
      GS.Store.init();

      document.getElementById("logout-btn").onclick = () => this.logout();
      document.getElementById("reset-demo-btn").onclick = () => this.resetDemo();
      document.getElementById("quick-switch").onchange = (e) => {
        const uname = e.target.value;
        if (!uname) return;
        try {
          const res = GS.Controllers.AuthenticateController.authenticateSSO(uname, "york1234");
          GS.UIUtils.showToast(`Switched account to ${res.user.name}`, "info");
          this.enterWorkspace(res.user);
        } catch (err) {
          GS.UIUtils.showToast(err.message, "error");
        }
      };

      const existing = GS.Controllers.AuthenticateController.getCurrentUser();
      if (existing) {
        this.enterWorkspace(existing);
      } else {
        this.showLogin();
      }
    },

    populateQuickSwitcher(currentUser) {
      const sel = document.getElementById("quick-switch");
      const users = GS.Controllers.AuthenticateController.listAllUsersForSwitcher();
      sel.innerHTML = users
        .map(
          (u) =>
            `<option value="${GS.UIUtils.escapeHtml(u.username)}" ${u.username === currentUser.username ? "selected" : ""}>${GS.UIUtils.escapeHtml(u.name)} (${u.role})</option>`
        )
        .join("");
    },

    showLogin() {
      document.getElementById("topbar").classList.add("hidden");
      document.getElementById("student-view").classList.add("hidden");
      document.getElementById("instructor-view").classList.add("hidden");
      document.getElementById("login-view").classList.remove("hidden");
      GS.Boundaries.LoginUI.render((user) => this.enterWorkspace(user));
    },

    enterWorkspace(user) {
      document.getElementById("login-view").classList.add("hidden");
      document.getElementById("topbar").classList.remove("hidden");
      const roleLabel = user.role === "instructor" ? "Instructor" : "Student";
      document.getElementById("user-badge").textContent = `${user.name} (${roleLabel})`;
      this.populateQuickSwitcher(user);

      if (user.role === "instructor") {
        document.getElementById("student-view").classList.add("hidden");
        document.getElementById("instructor-view").classList.remove("hidden");
        GS.Boundaries.InstructorUI.mount(user);
      } else {
        document.getElementById("instructor-view").classList.add("hidden");
        document.getElementById("student-view").classList.remove("hidden");
        GS.Boundaries.StudentUI.mount(user);
      }
    },

    resetDemo() {
      if (!confirm("Reset GroupSync data back to the original ITEC 4010 / ITEC 3020 demo state?")) return;
      GS.Store.resetToSeed();
      const current = GS.Controllers.AuthenticateController.getCurrentUser();
      GS.UIUtils.showToast("Demo data reset to initial ITEC 4010 seed.", "success");
      if (current) this.enterWorkspace(current);
      else this.showLogin();
    },

    logout() {
      GS.Controllers.AuthenticateController.logout();
      GS.UIUtils.showToast("Signed out of GroupSync.", "info");
      this.showLogin();
    },
  };

  GS.App = App;
  window.addEventListener("DOMContentLoaded", () => App.init());
})(window);
