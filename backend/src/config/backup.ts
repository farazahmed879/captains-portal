import path from 'path';

/**
 * Backup settings, all from environment variables (see .env.example).
 * A destination is used only when all of its variables are set.
 */
export const getBackupConfig = () => {
  const env = process.env;
  const email = {
    /**
     * Resend (HTTPS email API) is used when RESEND_API_KEY is set: most hosts (DigitalOcean Droplets,
     * Railway, Render free) block outbound SMTP ports. Otherwise Gmail SMTP as before.
     */
    resendApiKey: env.RESEND_API_KEY || '',
    /** Sender for Resend. Without a verified domain, onboarding@resend.dev can only mail your own address. */
    from: env.BACKUP_EMAIL_FROM || 'Captains Portal Backups <onboarding@resend.dev>',
    host: env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(env.SMTP_PORT || 465),
    user: env.SMTP_USER || '',
    pass: env.SMTP_PASS || '',
    to: env.BACKUP_EMAIL_TO || '',
  };
  const emailProvider: 'resend' | 'smtp' | null = !email.to
    ? null
    : email.resendApiKey
    ? 'resend'
    : email.user && email.pass
    ? 'smtp'
    : null;
  const drive = {
    clientId: env.GOOGLE_DRIVE_CLIENT_ID || '',
    clientSecret: env.GOOGLE_DRIVE_CLIENT_SECRET || '',
    refreshToken: env.GOOGLE_DRIVE_REFRESH_TOKEN || '',
    folderId: env.GOOGLE_DRIVE_FOLDER_ID || '',
  };
  return {
    /** Weekly schedule (cron syntax) and its time zone. Default: Sunday 02:00 Pakistan time. */
    schedule: env.BACKUP_CRON || '0 2 * * 0',
    timezone: env.BACKUP_TIMEZONE || 'Asia/Karachi',
    scheduleEnabled: env.BACKUP_SCHEDULE_ENABLED !== 'false',
    /** Passphrase for AES-256-GCM encryption of the backup file. Strongly recommended. */
    encryptionKey: env.BACKUP_ENCRYPTION_KEY || '',
    /** Where backup files are kept on the server, and how many of them. */
    dir: path.resolve(env.BACKUP_DIR || path.join(process.cwd(), 'backups')),
    keepFiles: Math.max(1, Number(env.BACKUP_KEEP_FILES || 8)),
    email,
    emailProvider,
    emailConfigured: emailProvider !== null,
    drive,
    driveConfigured: Boolean(drive.clientId && drive.clientSecret && drive.refreshToken),
    /** Gmail rejects attachments over 25 MB; stay under it with room for encoding. */
    maxEmailAttachmentBytes: 18 * 1024 * 1024,
  };
};

export type BackupConfig = ReturnType<typeof getBackupConfig>;
