import cron from 'node-cron';
import { getBackupConfig } from '../config/backup';
import { backupService } from '../services/backup.service';

/**
 * Weekly automatic backup (BACKUP_CRON, default Sunday 02:00 Asia/Karachi). Runs inside the API
 * process, so it only fires while the server is running. Disable with BACKUP_SCHEDULE_ENABLED=false.
 */
export const startBackupScheduler = () => {
  const config = getBackupConfig();
  if (!config.scheduleEnabled) {
    console.log('ℹ️  Weekly backups are disabled (BACKUP_SCHEDULE_ENABLED=false).');
    return;
  }
  if (!cron.validate(config.schedule)) {
    console.error(`❌ BACKUP_CRON "${config.schedule}" is not a valid cron expression; weekly backups are off.`);
    return;
  }
  cron.schedule(
    config.schedule,
    () => {
      backupService
        .run('scheduled')
        .then((r) => console.log(`✅ Scheduled backup ${r.fileName} (${r.status})`))
        .catch((err) => console.error('❌ Scheduled backup failed:', err?.message || err));
    },
    { timezone: config.timezone }
  );
  console.log(`🗄️  Weekly backups scheduled: "${config.schedule}" (${config.timezone})`);
};
