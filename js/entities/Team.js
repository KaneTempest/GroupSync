/**
 * <<entity>> Team class storing matchScore directly (Deliverable 2 Important Modelling Decision #3).
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Entities = GS.Entities || {};

  class Team {
    constructor({ teamID, courseID, teamName, matchScore, minTeamSize, maxTeamSize, scoreBreakdown = {}, createdAt }) {
      this.teamID = teamID;
      this.courseID = courseID;
      this.teamName = teamName;
      this.matchScore = Number(matchScore);
      this.minTeamSize = Number(minTeamSize);
      this.maxTeamSize = Number(maxTeamSize);
      this.scoreBreakdown = scoreBreakdown;
      this.createdAt = createdAt || new Date().toISOString();
    }

    getTeamDetails(members = []) {
      return {
        teamID: this.teamID,
        courseID: this.courseID,
        teamName: this.teamName,
        matchScore: this.matchScore,
        minTeamSize: this.minTeamSize,
        maxTeamSize: this.maxTeamSize,
        scoreBreakdown: this.scoreBreakdown,
        members,
        createdAt: this.createdAt,
      };
    }
  }

  GS.Entities.Team = Team;
})(window);
