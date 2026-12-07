/**
 * <<entity>> Task class for team task tracking (FR8).
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Entities = GS.Entities || {};

  class Task {
    constructor({ taskID, teamID, assignedStudentID, createdByStudentID, taskInfo, dueDate, completionStatus = "To Do", createdAt, updatedAt }) {
      this.taskID = taskID;
      this.teamID = teamID;
      this.assignedStudentID = assignedStudentID;
      this.createdByStudentID = createdByStudentID;
      this.taskInfo = taskInfo;
      this.dueDate = dueDate;
      this.completionStatus = completionStatus;
      this.createdAt = createdAt || new Date().toISOString();
      this.updatedAt = updatedAt || this.createdAt;
    }

    updateStatus(newStatus) {
      const valid = GS.Constants.VALID_TASK_STATUSES;
      if (!valid.includes(newStatus)) {
        throw new Error(`Invalid task status "${newStatus}".`);
      }
      this.completionStatus = newStatus;
      this.updatedAt = new Date().toISOString();
    }
  }

  GS.Entities.Task = Task;
})(window);
