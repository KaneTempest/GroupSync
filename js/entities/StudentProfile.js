/**
 * <<entity>> StudentProfile (0..1 per Student, separated from Student per Deliverable 2).
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Entities = GS.Entities || {};

  class StudentProfile {
    constructor(data) {
      this.profileID = data.profileID;
      this.studentID = data.studentID;
      this.q_avail_1 = Number(data.q_avail_1);
      this.q_avail_2 = Number(data.q_avail_2);
      this.q_avail_3 = Number(data.q_avail_3);
      this.q_skill_1 = Number(data.q_skill_1);
      this.q_skill_2 = Number(data.q_skill_2);
      this.q_skill_3 = Number(data.q_skill_3);
      this.q_style_1 = Number(data.q_style_1);
      this.q_style_2 = Number(data.q_style_2);
      this.q_style_3 = Number(data.q_style_3);
      this.skillTags = data.skillTags || "";
      this.availabilitySummary = data.availabilitySummary || "";
      this.workStyleSummary = data.workStyleSummary || "";
      this.updatedAt = data.updatedAt || new Date().toISOString();
    }

    availabilityVector() { return [this.q_avail_1, this.q_avail_2, this.q_avail_3]; }
    skillVector() { return [this.q_skill_1, this.q_skill_2, this.q_skill_3]; }
    workStyleVector() { return [this.q_style_1, this.q_style_2, this.q_style_3]; }

    availabilityTotal() { return this.q_avail_1 + this.q_avail_2 + this.q_avail_3; }
    skillTotal() { return this.q_skill_1 + this.q_skill_2 + this.q_skill_3; }
    workStyleTotal() { return this.q_style_1 + this.q_style_2 + this.q_style_3; }
    totalScore() { return this.availabilityTotal() + this.skillTotal() + this.workStyleTotal(); }
  }

  GS.Entities.StudentProfile = StudentProfile;
})(window);
