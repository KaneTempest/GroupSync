/**
 * Application constants, NFR thresholds, and the 9-question 1-5 Likert bank.
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});

  GS.Constants = {
    APP_VERSION: "1.0.0-modular-prototype",
    STORAGE_KEY: "groupsync_itec4010_db_v1",
    SESSION_KEY: "groupsync_itec4010_session_v1",
    MAX_MATCH_TIME_MS: 60000,   // NFR1
    TARGET_RESPONSE_MS: 2000,   // NFR2
    VALID_TASK_STATUSES: ["To Do", "In Progress", "Completed"],
    VALID_ISSUE_STATUSES: ["Open", "Under Review", "Resolved"],
    QUESTION_BANK: {
      availability: [
        { key: "q_avail_1", label: "Weekday evening availability (6 PM - 10 PM)" },
        { key: "q_avail_2", label: "Weekend collaboration availability" },
        { key: "q_avail_3", label: "Responsiveness to team updates & check-ins" },
      ],
      skill_set: [
        { key: "q_skill_1", label: "Software development & coding confidence" },
        { key: "q_skill_2", label: "Systems analysis, UML modeling & architecture" },
        { key: "q_skill_3", label: "Technical writing, testing & presentation skills" },
      ],
      work_style: [
        { key: "q_style_1", label: "Preference for starting deliverables early vs. near deadlines" },
        { key: "q_style_2", label: "Comfort taking leadership & coordinating team tasks" },
        { key: "q_style_3", label: "Preference for structured milestones & regular meetings" },
      ],
    },
  };
})(window);
