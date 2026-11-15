/**
 * Minimal Google Drive upload over the REST API (no SDK). Uses an OAuth refresh token for the
 * Drive owner's account, because service accounts cannot store files in a personal "My Drive".
 * Get the token once with: npm run backup:drive-token
 */
interface DriveCredentials {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  folderId?: string;
}

const getAccessToken = async ({ clientId, clientSecret, refreshToken }: DriveCredentials): Promise<string> => {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(`Google sign-in failed: ${data.error_description || data.error || res.status}`);
  }
  return data.access_token;
};

/** Uploads a file; returns its Drive file id. */
export const uploadToDrive = async (
  creds: DriveCredentials,
  fileName: string,
  content: Buffer,
  mimeType = 'application/octet-stream'
): Promise<string> => {
  const token = await getAccessToken(creds);
  const boundary = `cpbackup${Date.now()}`;
  const metadata = { name: fileName, ...(creds.folderId ? { parents: [creds.folderId] } : {}) };
  const body = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
        `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`
    ),
    content,
    Buffer.from(`\r\n--${boundary}--`),
  ]);
  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok || !data.id) throw new Error(`Drive upload failed: ${data.error?.message || res.status}`);
  return data.id;
};
