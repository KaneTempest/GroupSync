/**
 * <<entity>> User superclass and Student / Instructor subclasses (DDR 2).
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Entities = GS.Entities || {};

  class User {
    constructor({ userID, username, name, email, role, passwordHash, createdAt }) {
      this.userID = userID;
      this.username = username;
      this.name = name;
      this.email = email;
      this.role = role;
      this.passwordHash = passwordHash;
      this.createdAt = createdAt || new Date().toISOString();
    }

    login() {
      return Boolean(this.userID && this.email);
    }

    logout() {
      return true;
    }

    toPublicJSON() {
      return {
        userID: this.userID,
        username: this.username,
        name: this.name,
        email: this.email,
        role: this.role,
        createdAt: this.createdAt,
      };
    }
  }

  class Student extends User {
    constructor(data) {
      super({ ...data, role: "student" });
      this.studentNumber = data.studentNumber || "";
    }

    toPublicJSON() {
      return {
        ...super.toPublicJSON(),
        studentNumber: this.studentNumber,
      };
    }
  }

  class Instructor extends User {
    constructor(data) {
      super({ ...data, role: "instructor" });
      this.instructorNumber = data.instructorNumber || "";
      this.department = data.department || "School of Information Technology";
    }

    toPublicJSON() {
      return {
        ...super.toPublicJSON(),
        instructorNumber: this.instructorNumber,
        department: this.department,
      };
    }
  }

  GS.Entities.User = User;
  GS.Entities.Student = Student;
  GS.Entities.Instructor = Instructor;
})(window);
