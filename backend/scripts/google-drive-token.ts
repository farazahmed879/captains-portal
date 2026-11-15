/**
 * One-time helper: gets the Google Drive refresh token that weekly backups use to upload.
 *
 *   1. In Google Cloud Console: create a project, enable "Google Drive API", and create an
 *      OAuth client ID of type "Desktop app". Put its id/secret in backend/.env as
 *      GOOGLE_DRIVE_CLIENT_ID and GOOGLE_DRIVE_CLIENT_SECRET.
 *   2. Run: npm run backup:drive-token
 *   3. Open the printed link, sign in with the Google account whose Drive should hold the backups,
 *      and allow access. The refresh token is printed: put it in .env as GOOGLE_DRIVE_REFRESH_TOKEN.
 *
 * Scope is "drive.file": the app can only see files it created itself, not the rest of the Drive.
 */
import dotenv from 'dotenv';
dotenv.config();
import http from 'http';
import crypto from 'crypto';

const clientId = process.env.GOOGLE_DRIVE_CLIENT_ID;
const clientSecret = process.env.GOOGLE_DRIVE_CLIENT_SECRET;
if (!clientId || !clientSecret) {
  console.error('Set GOOGLE_DRIVE_CLIENT_ID and GOOGLE_DRIVE_CLIENT_SECRET in backend/.env first.');
  process.exit(1);
}

const PORT = 53682;
const redirectUri = `http://127.0.0.1:${PORT}/callback`;
const state = crypto.randomBytes(16).toString('hex');
const authUrl =
  'https://accounts.google.com/o/oauth2/v2/auth?' +
  new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/drive.file',
    access_type: 'offline',
    prompt: 'consent',
    state,
  });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', redirectUri);
  if (url.pathname !== '/callback') return res.writeHead(404).end();
  const code = url.searchParams.get('code');
  if (!code || url.searchParams.get('state') !== state) {
    res.writeHead(400).end('Sign-in was cancelled or the link is stale. Run the command again.');
    return;
  }
  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    const data: any = await tokenRes.json();
    if (!data.refresh_token) throw new Error(data.error_description || data.error || 'No refresh token returned.');
    res.writeHead(200, { 'Content-Type': 'text/plain' }).end('Done. You can close this tab and go back to the terminal.');
    console.log('\nAdd this line to backend/.env:\n');
    console.log(`GOOGLE_DRIVE_REFRESH_TOKEN=${data.refresh_token}\n`);
  } catch (err: any) {
    res.writeHead(500).end('Could not get the token; see the terminal.');
    console.error(err?.message || err);
  } finally {
    server.close();
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('Open this link in your browser and allow access:\n');
  console.log(authUrl + '\n');
});
