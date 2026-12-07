/**
 * <<boundary>> LoginUI (Deliverable 2 DDR 1).
 * Simulated Passport York SSO Sign-In, Registration, and One-Click Demo Accounts (FR1, NFR4, C1).
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Boundaries = GS.Boundaries || {};

  const LoginUI = {
    mode: "login",

    render(onAuthenticated) {
      const el = document.getElementById("login-view");
      el.innerHTML = `
        <div class="auth-wrapper">
          <div class="auth-hero">
            <div class="brand-mark">GS</div>
            <h1>GroupSync</h1>
            <p>York University Automated Team Matching &amp; Contribution Tracking</p>
          </div>

          <div class="card">
            <div class="sso-banner">
              <strong>Passport York SSO (Simulated &middot; C1):</strong> Sign in with your York University credentials. Every authentication attempt is recorded in the login audit log (NFR4).
            </div>

            <div class="tabs" style="margin-bottom: 16px;">
              <button class="tab-btn ${this.mode === "login" ? "active" : ""}" id="tab-login">Sign In</button>
              <button class="tab-btn ${this.mode === "register" ? "active" : ""}" id="tab-register">Register Account</button>
            </div>

            ${this.mode === "login" ? this._loginFormHtml() : this._registerFormHtml()}
          </div>

          <div class="card">
            <div class="card-title" style="font-size: 0.95rem;">One-Click Demo Accounts (Password: <code>york1234</code>)</div>
            <p class="card-subtitle">Explore Student and Instructor scenarios immediately.</p>
            <div class="demo-grid">
              <button class="demo-btn" data-user="dkwan">
                <strong>Prof. David Kwan</strong>
                <span>Instructor &middot; Courses, Matching &amp; Charts</span>
              </button>
              <button class="demo-btn" data-user="dlin">
                <strong>Danny Lin</strong>
                <span>Student &middot; Matched team, tasks &amp; emails</span>
              </button>
              <button class="demo-btn" data-user="nkim">
                <strong>Noah Kim</strong>
                <span>Student &middot; No profile yet (0..1 demo)</span>
              </button>
              <button class="demo-btn" data-user="ctremblay">
                <strong>Chloe Tremblay</strong>
                <span>Student &middot; Join ITEC4010A via code</span>
              </button>
            </div>
          </div>
        </div>
      `;

      el.querySelector("#tab-login").onclick = () => { this.mode = "login"; this.render(onAuthenticated); };
      el.querySelector("#tab-register").onclick = () => { this.mode = "register"; this.render(onAuthenticated); };

      el.querySelectorAll(".demo-btn").forEach((btn) => {
        btn.onclick = () => {
          try {
            const res = GS.Controllers.AuthenticateController.authenticateSSO(btn.dataset.user, "york1234");
            GS.UIUtils.showToast(`Signed in as ${res.user.name}`, "success");
            onAuthenticated(res.user);
          } catch (err) {
            GS.UIUtils.showToast(err.message, "error");
          }
        };
      });

      if (this.mode === "login") {
        el.querySelector("#login-form").onsubmit = (e) => {
          e.preventDefault();
          const username = el.querySelector("#login-username").value;
          const password = el.querySelector("#login-password").value;
          try {
            const res = GS.Controllers.AuthenticateController.authenticateSSO(username, password);
            GS.UIUtils.showToast(`Welcome back, ${res.user.name}`, "success");
            onAuthenticated(res.user);
          } catch (err) {
            GS.UIUtils.showToast(err.message, "error");
          }
        };
      } else {
        const roleSelect = el.querySelector("#reg-role");
        const idLabel = el.querySelector("#reg-id-label");
        roleSelect.onchange = () => {
          idLabel.textContent = roleSelect.value === "student" ? "Student Number" : "Instructor Number";
        };
        el.querySelector("#register-form").onsubmit = (e) => {
          e.preventDefault();
          try {
            const res = GS.Controllers.AuthenticateController.registerSSOUser({
              name: el.querySelector("#reg-name").value,
              username: el.querySelector("#reg-username").value,
              email: el.querySelector("#reg-email").value,
              password: el.querySelector("#reg-password").value,
              role: roleSelect.value,
              identifierNumber: el.querySelector("#reg-id").value,
            });
            GS.UIUtils.showToast(`Registered & signed in as ${res.user.name}`, "success");
            onAuthenticated(res.user);
          } catch (err) {
            GS.UIUtils.showToast(err.message, "error");
          }
        };
      }
    },

    _loginFormHtml() {
      return `
        <form id="login-form">
          <div class="form-group">
            <label class="form-label" for="login-username">Passport York Username or Email</label>
            <input id="login-username" class="form-control" placeholder="e.g., dlin or dkwan@yorku.ca" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="login-password">Password</label>
            <input id="login-password" type="password" class="form-control" placeholder="Enter password (york1234)" required />
          </div>
          <button type="submit" class="btn btn-primary btn-block">Sign In with Passport York SSO</button>
        </form>
      `;
    },

    _registerFormHtml() {
      return `
        <form id="register-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="reg-name">Full Name</label>
              <input id="reg-name" class="form-control" placeholder="e.g., Alex Morgan" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="reg-role">Role</label>
              <select id="reg-role" class="form-control">
                <option value="student">Student</option>
                <option value="instructor">Instructor</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="reg-username">Username</label>
              <input id="reg-username" class="form-control" placeholder="e.g., amorgan" required />
            </div>
            <div class="form-group">
              <label class="form-label" id="reg-id-label" for="reg-id">Student Number</label>
              <input id="reg-id" class="form-control" placeholder="e.g., 221999123" required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-email">York University Email</label>
            <input id="reg-email" type="email" class="form-control" placeholder="name@my.yorku.ca or name@yorku.ca" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-password">Password (min 6 chars)</label>
            <input id="reg-password" type="password" class="form-control" minlength="6" required />
          </div>
          <button type="submit" class="btn btn-primary btn-block">Register &amp; Sign In</button>
        </form>
      `;
    },
  };

  GS.Boundaries.LoginUI = LoginUI;
})(window);
