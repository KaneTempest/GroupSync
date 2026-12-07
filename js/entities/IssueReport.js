/**
 * <<entity>> IssueReport class for student-to-instructor escalations (FR10).
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Entities = GS.Entities || {};

  class IssueReport {
    constructor({ issueID, teamID, studentID, description, status = "Open", createdAt }) {
      this.issueID = issueID;
      this.teamID = teamID;
      this.studentID = studentID;
      this.description = description;
      this.status = status;
      this.createdAt = createdAt || new Date().toISOString();
    }
  }

  GS.Entities.IssueReport = IssueReport;
})(window);
