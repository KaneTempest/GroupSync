/**
 * Simulated Outbound Email Notification Service (FR7).
 * Stores dispatched match notifications in the local database for in-app Inbox/Outbox inspection.
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Services = GS.Services || {};

  GS.Services.EmailService = {
    sendMatchEmail({ studentID, recipientEmail, studentName, courseID, courseCode, courseName, teamID, teamName, matchScore, teammates }) {
      const db = GS.Store.getState();
      const subject = `[GroupSync] You have been matched to ${teamName} in ${courseCode}!`;
      const body = [
        `Hi ${studentName},`,
        "",
        `GroupSync has matched you into ${teamName} for ${courseName} (${courseCode}).`,
        `Team Compatibility Match Score: ${matchScore}/100`,
        `Team Members: ${teammates.join(", ")}`,
        "",
        "Sign in to GroupSync to review teammates and start tracking project tasks.",
        "— GroupSync Team Matching Service (York University)",
      ].join("\n");

      const notif = {
        notificationID: GS.Store.nextId("emailNotifications"),
        recipientStudentID: studentID,
        recipientName: studentName,
        recipientEmail,
        courseID,
        courseCode,
        courseName,
        teamID,
        teamName,
        subject,
        body,
        sentAt: new Date().toISOString(),
      };
      db.emailNotifications.unshift(notif);
      GS.Store.save();
      return notif;
    },
  };
})(window);
