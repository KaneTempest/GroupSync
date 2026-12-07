/**
 * <<entity>> Course and Enrollment classes.
 * Enrollment links Student <-> Course and connects to 0..1 Team (enforcing BR1).
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Entities = GS.Entities || {};

  class Course {
    constructor({ courseID, courseName, courseCode, minTeamSize, maxTeamSize, instructorID, createdAt }) {
      this.courseID = courseID;
      this.courseName = courseName;
      this.courseCode = courseCode;
      this.minTeamSize = Number(minTeamSize);
      this.maxTeamSize = Number(maxTeamSize);
      this.instructorID = instructorID;
      this.createdAt = createdAt || new Date().toISOString();
    }
  }

  class Enrollment {
    constructor({ enrollmentID, studentID, courseID, teamID = null, enrollmentDate }) {
      this.enrollmentID = enrollmentID;
      this.studentID = studentID;
      this.courseID = courseID;
      this.teamID = teamID;
      this.enrollmentDate = enrollmentDate || new Date().toISOString();
    }
  }

  GS.Entities.Course = Course;
  GS.Entities.Enrollment = Enrollment;
})(window);
