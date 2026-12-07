/**
 * Downloadable JSON Database Backup & Restore Service (NFR8).
 */
(function (global) {
  const GS = (global.GroupSync = global.GroupSync || {});
  GS.Services = GS.Services || {};

  GS.Services.BackupService = {
    createAndDownloadBackup() {
      const db = GS.Store.getState();
      const now = new Date();
      const stamp = now.toISOString().replace(/[:.]/g, "-").slice(0, 19);
      const filename = `groupsync_backup_${stamp}.json`;
      const payload = JSON.stringify(
        {
          exportedAt: now.toISOString(),
          version: GS.Constants.APP_VERSION,
          data: db,
        },
        null,
        2
      );

      const sizeBytes = new Blob([payload]).size;
      const record = {
        backupID: GS.Store.nextId("backups"),
        filename,
        sizeBytes,
        createdAt: now.toISOString(),
      };
      db.backups.unshift(record);
      GS.Store.save();

      // Trigger browser file download
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      return record;
    },

    restoreFromJSONText(jsonText) {
      const parsed = JSON.parse(jsonText);
      const data = parsed && parsed.data ? parsed.data : parsed;
      if (!data || !Array.isArray(data.users) || !Array.isArray(data.courses)) {
        throw new Error("Invalid GroupSync backup file format.");
      }
      GS.Store.replaceState(data);
      return true;
    },
  };
})(window);
