/**
 * <<control>> AuthenticateController (Deliverable 2 DDR 1).
 * Handles simulated Passport York SSO login/registration, sessions, and audit logs (FR1, NFR4, C1).
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Controllers = GS.Controllers || {};

  function toUserEntity(raw) {
    if (!raw) return null;
    if (raw.role === "instructor") return new GS.Entities.Instructor(raw);
    return new GS.Entities.Student(raw);
  }

  GS.Controllers.AuthenticateController = {
    logAttempt({ userID = null, usernameAttempted, role = null, success, reason = "" }) {
      const db = GS.Store.getState();
      db.loginLogs.unshift({
        logID: GS.Store.nextId("loginLogs"),
        userID,
        usernameAttempted: usernameAttempted || "<empty>",
        role,
        success: Boolean(success),
        reason,
        attemptedAt: new Date().toISOString(),
      });
      if (db.loginLogs.length > 200) db.loginLogs.length = 200;
      GS.Store.save();
    },

    authenticateSSO(usernameOrEmail, password) {
      return GS.UIUtils.measureOp(() => {
        const ident = (usernameOrEmail || "").trim().toLowerCase();
        if (!ident || !password) {
          this.logAttempt({ usernameAttempted: ident, success: false, reason: "Missing credentials" });
          throw new Error("Passport York username/email and password are required.");
        }

        const db = GS.Store.getState();
        const found = db.users.find(
          (u) => u.username.toLowerCase() === ident || u.email.toLowerCase() === ident
        );
        if (!found) {
          this.logAttempt({ usernameAttempted: ident, success: false, reason: "User not found" });
          throw new Error("Invalid Passport York credentials.");
        }

        if (!GS.Services.SSOService.verifyPassword(password, found.passwordHash)) {
          this.logAttempt({
            userID: found.userID,
            usernameAttempted: ident,
            role: found.role,
            success: false,
            reason: "Incorrect password",
          });
          throw new Error("Invalid Passport York credentials.");
        }

        const token = GS.Services.SSOService.generateToken();
        const session = { token, userID: found.userID, createdAt: new Date().toISOString() };
        localStorage.setItem(GS.Constants.SESSION_KEY, JSON.stringify(session));

        this.logAttempt({
          userID: found.userID,
          usernameAttempted: found.username,
          role: found.role,
          success: true,
          reason: "SSO Access Granted",
        });

        return { ssoToken: token, user: toUserEntity(found) };
      });
    },

    registerSSOUser({ name, username, email, password, role, identifierNumber, department }) {
      return GS.UIUtils.measureOp(() => {
        const cleanName = (name || "").trim();
        const cleanUser = (username || "").trim().toLowerCase();
        const cleanEmail = (email || "").trim().toLowerCase();
        const cleanRole = (role || "student").trim().toLowerCase();
        const cleanId = (identifierNumber || "").trim();

        if (!cleanName || !cleanUser || !cleanEmail || !password || !cleanId) {
          throw new Error("All registration fields are required.");
        }
        if (cleanRole !== "student" && cleanRole !== "instructor") {
          throw new Error("Role must be student or instructor.");
        }
        if (!cleanEmail.endsWith("@yorku.ca") && !cleanEmail.endsWith("@my.yorku.ca")) {
          throw new Error("Please use a York University email (@yorku.ca or @my.yorku.ca).");
        }
        if (password.length < 6) {
          throw new Error("Password must be at least 6 characters.");
        }

        const db = GS.Store.getState();
        if (db.users.some((u) => u.username.toLowerCase() === cleanUser || u.email.toLowerCase() === cleanEmail)) {
          throw new Error("Username or York email is already registered.");
        }

        const record = {
          userID: GS.Store.nextId("users"),
          username: cleanUser,
          email: cleanEmail,
          name: cleanName,
          role: cleanRole,
          passwordHash: GS.Services.SSOService.hashPassword(password),
          createdAt: new Date().toISOString(),
        };
        if (cleanRole === "student") {
          record.studentNumber = cleanId;
        } else {
          record.instructorNumber = cleanId;
          record.department = department || "School of Information Technology";
        }

        db.users.push(record);
        GS.Store.save();

        return this.authenticateSSO(cleanUser, password);
      });
    },

    getCurrentUser() {
      const raw = localStorage.getItem(GS.Constants.SESSION_KEY);
      if (!raw) return null;
      try {
        const session = JSON.parse(raw);
        const db = GS.Store.getState();
        const found = db.users.find((u) => u.userID === session.userID);
        return toUserEntity(found);
      } catch (_) {
        return null;
      }
    },

    logout() {
      localStorage.removeItem(GS.Constants.SESSION_KEY);
    },

    getLoginLogs(user) {
      if (!user || user.role !== "instructor") {
        throw new Error("Forbidden (NFR3): Only instructors can view SSO login audit logs.");
      }
      return GS.Store.getState().loginLogs.slice(0, 60);
    },

    listAllUsersForSwitcher() {
      return GS.Store.getState().users.map((u) => ({
        username: u.username,
        name: u.name,
        role: u.role,
      }));
    },
  };
})(window);
