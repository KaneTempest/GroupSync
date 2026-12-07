/**
 * Shared UI helpers: HTML escaping, toast notifications, latency tracker (NFR2), and formatting.
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});

  GS.UIUtils = {
    escapeHtml(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    },

    formatTime(isoStr) {
      if (!isoStr) return "—";
      try {
        const d = new Date(isoStr);
        return d.toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      } catch (_) {
        return isoStr;
      }
    },

    showToast(message, type = "info") {
      const container = document.getElementById("toast-container");
      if (!container) return;
      const div = document.createElement("div");
      div.className = `toast ${type}`;
      div.textContent = message;
      container.appendChild(div);
      setTimeout(() => div.remove(), 4000);
    },

    measureOp(fn) {
      const start = performance.now();
      try {
        return fn();
      } finally {
        const ms = (performance.now() - start).toFixed(1);
        const badge = document.getElementById("latency-badge");
        if (badge) badge.textContent = `Op: ${ms} ms`;
      }
    },
  };
})(window);
