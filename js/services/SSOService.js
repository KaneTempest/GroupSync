/**
 * Simulated York University Passport York SSO Adapter (FR1, C1).
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Services = GS.Services || {};

  GS.Services.SSOService = {
    hashPassword(password) {
      // Deterministic lightweight hash for client-side prototype simulation
      let hash = 2166136261;
      const salted = `groupsync-yorku-sso:${password}`;
      for (let i = 0; i < salted.length; i++) {
        hash ^= salted.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      return "PYHASH-" + (hash >>> 0).toString(16).padStart(8, "0");
    },

    verifyPassword(password, storedHash) {
      return this.hashPassword(password) === storedHash;
    },

    generateToken() {
      const rand = Math.random().toString(36).slice(2) + Date.now().toString(36);
      return `PYSSO-${rand.toUpperCase()}`;
    },
  };
})(window);
