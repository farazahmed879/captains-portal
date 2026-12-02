# Deploying to a server (DigitalOcean Droplet)

One server runs everything with Docker: MongoDB, the API, the web app, and Caddy in front of them
for automatic HTTPS. Backups are sent off the server every day, to Google Drive and by e-mail.

```
browser ──HTTPS──▶ Caddy (:443) ──/api/*──▶ backend  (Express, :5000) ──▶ MongoDB (:27017, not public)
                                 └─ else ──▶ frontend (Next.js, :3000)
backend ──daily backup──▶ Google Drive + e-mail (Resend)
```

## 1. Before you start
- **A domain** (or subdomain) such as `portal.your-club.com`. HTTPS needs one, and phone
  notifications and "Install app" only work over HTTPS.
- **A new `JWT_SECRET`**: the old one was exposed (everyone signs in again once).
- **Resend account** (https://resend.com, free: 100 e-mails a day) for the backup e-mail. Droplets
  block SMTP, so Gmail SMTP does not work from the server. Sign up with the address that should
  receive the backups and create an API key.
- **Google Drive access** for the backup uploads (done once on your own computer):
  1. Google Cloud Console → create a project → enable **Google Drive API** → create an
     **OAuth client ID** of type *Desktop app*. On the OAuth consent screen, set the publishing
     status to **In production**: while it says *Testing*, Google expires the token after 7 days
     and the Drive uploads stop.
  2. On your computer, in `backend/`: put the client ID and secret in `backend/.env`
     (`GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_CLIENT_SECRET`) and run `npm run backup:drive-token`.
  3. Sign in with the Google account whose Drive should hold the backups. Copy the printed
     `GOOGLE_DRIVE_REFRESH_TOKEN`. Optional: `GOOGLE_DRIVE_FOLDER_ID` = the id at the end of a Drive
     folder's URL, to keep the backups in that folder.

## 2. Create the Droplet
DigitalOcean → Create → Droplet:
- Image **Ubuntu 24.04 LTS**, size **Basic, 1 GB RAM ($6)**, region **Bangalore** or **Singapore**,
  authentication **SSH key**.
- The whole app uses about 350 MB of memory when running. Building the web app needs more; the
  setup script adds 2 GB of swap for that, so updates build a little slowly but fine.

## 3. Point the domain at it
At your domain registrar, add an **A record**: `portal` (or `@`) → the Droplet's IP address.

## 4. Set up the server (once)
```bash
ssh root@YOUR_SERVER_IP
git clone https://github.com/farazahmed879/captains-portal.git /opt/captains-portal
cd /opt/captains-portal
bash deploy/setup-server.sh
```

## 5. Configuration files (never commit these)
```bash
cp deploy/.env.example deploy/.env       # domain, database login, backup folder
cp backend/.env.example backend/.env     # JWT, backups, push keys
openssl rand -hex 24                     # use this as MONGO_PASSWORD in deploy/.env
nano deploy/.env
nano backend/.env
```
In `backend/.env`:
- Leave `MONGODB_URI` and `DATABASE_URL` empty: the server's own database is set from `deploy/.env`.
- Keep `BACKUP_ENCRYPTION_KEY` and the `VAPID_*` keys **the same as before** (otherwise old backups
  can't be opened and every phone must turn notifications on again).
- Backups every day, off the server:
  ```
  BACKUP_CRON=0 2 * * *          # every day at 02:00 (Pakistan time)
  BACKUP_KEEP_FILES=3            # only the last 3 stay on the server
  BACKUP_EMAIL_TO=you@gmail.com  # same address you signed up to Resend with
  RESEND_API_KEY=re_...
  GOOGLE_DRIVE_CLIENT_ID=...
  GOOGLE_DRIVE_CLIENT_SECRET=...
  GOOGLE_DRIVE_REFRESH_TOKEN=...
  GOOGLE_DRIVE_FOLDER_ID=...     # optional
  ```

## 6. Start
```bash
bash deploy/deploy.sh
```
The first build takes several minutes. Then open `https://YOUR_DOMAIN`.

## 7. Bring over the data from MongoDB Atlas (once)
In Atlas → Network Access, temporarily allow the Droplet's IP, then:
```bash
bash deploy/import-from-atlas.sh 'mongodb+srv://USER:<YOUR_PASSWORD>@cluster0.xxxxx.mongodb.net/captains_portal'
```
Open `https://YOUR_DOMAIN`, sign in and check your data. Then remove the IP from Atlas; once you
are sure everything is there, you can delete the Atlas cluster.

## Deploying with Portainer (instead of steps 4–7)
Portainer builds and runs the same four containers from GitHub, with every setting in Portainer's
"Environment variables" (no `.env` files on the server). The file is `deploy/portainer-stack.yml`.

**1. Swap (once, over SSH or the Droplet's web console).** Building the web app needs more than 1 GB:
```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```
If the firewall (ufw) is on, allow the site: `ufw allow 80/tcp && ufw allow 443/tcp` (and Portainer's port, e.g. 9443).

**2. Settings.** On your computer, copy `deploy/portainer.env.example`, fill it in
(at least `MONGO_PASSWORD` and a new `JWT_SECRET`; keep `BACKUP_ENCRYPTION_KEY` and the `VAPID_*`
keys the same as before). Leave `SITE_ADDRESS` empty until you have a domain.

**3. Stack.** Portainer → Stacks → Add stack:
- Name: `captains-portal`
- Build method: **Repository**; URL `https://github.com/farazahmed879/captains-portal`,
  reference `refs/heads/main`, compose path `deploy/portainer-stack.yml`.
  Private repository: turn on Authentication with your GitHub user name and a personal access
  token (fine-grained, this repository only, "Contents: read-only").
- Environment variables: **Load variables from .env file** → your filled-in copy.
- Deploy the stack. It downloads the ready-made images from Docker Hub (a few minutes).

**4. Open `http://YOUR_SERVER_IP`.** The database starts empty, so either:
- bring over the data from Atlas (in Atlas → Network Access, allow the Droplet's IP first), over SSH:
  ```bash
  docker exec -i captains-portal-mongo-1 sh -c 'mongodump --quiet --uri="$1" --archive' _ 'mongodb+srv://USER:<YOUR_PASSWORD>@cluster0.xxxxx.mongodb.net/captains_portal' \
    | docker exec -i captains-portal-mongo-1 sh -c 'mongorestore --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --archive --drop --nsFrom="captains_portal.*" --nsTo="captains_portal.*"'
  docker restart captains-portal-backend-1
  ```
- or start fresh: Portainer → Containers → `captains-portal-backend-1` → Console → `node dist/seed.js`
  (creates only the super admin and the test captain; it refuses to run if users exist).

**Updating:** the server does not build anything: the API, web and Caddy images are built on your
computer and pushed to Docker Hub. Commit, then run `bash deploy/build-and-push-images.sh` (once:
`docker login`), push to GitHub, and in Portainer open the stack → **Pull and redeploy** (tick
"Re-pull image and redeploy"). To go back to an earlier release, set the stack variable
`IMAGE_TAG` to that commit (e.g. `bf258b3`) and redeploy. **A domain later:** point its A record at the Droplet, set
`SITE_ADDRESS` (e.g. `portal.your-club.com`) and `ACME_EMAIL` in the stack's variables, and
redeploy: Caddy gets HTTPS by itself, nothing is rebuilt.

Backups: the app backups are in the `captains-portal_app_backups` volume and go to e-mail / Google
Drive as in step 8. The nightly `mongodump` (`db-backup.sh`) is part of the SSH setup only.
Never delete the stack's volumes: `captains-portal_mongo_data` is the database.

## 8. Check the backups
As super admin: **Settings → Backups → Back up now**. The row should show *Sent* for both e-mail
and Google Drive, the e-mail should arrive with the encrypted file attached, and the file should
appear in Drive. After that it runs by itself every day; if a scheduled backup fails you get an
e-mail saying so.

## Backups
| Copy | Where | When | Kept |
|---|---|---|---|
| **App backup (encrypted)** | **Google Drive + e-mail** | every day 02:00 | Drive/e-mail: until you delete them |
| App backup (encrypted) | server `/var/backups/captains-portal/app` | same | last 3 |
| Database dump (`mongodump`) | server `/var/backups/captains-portal/mongodump` | every night 03:00 | 3 days |

The off-server copies (Drive, e-mail) are what protect you if the server is lost. The server
copies are only for a quick undo:
```bash
bash deploy/db-backup.sh                       # dump now
ls -lt /var/backups/captains-portal/mongodump   # list dumps
bash deploy/db-restore.sh <dump file>           # restore (takes a safety dump first)
```
### Restoring an app backup (from Google Drive or the e-mail)
Copy the `.json.gz.enc` file to the server, then restore it:
```bash
scp captains-portal-backup_2026-01-31_0200.json.gz.enc root@YOUR_SERVER_IP:/root/
bash deploy/app-restore.sh /root/captains-portal-backup_2026-01-31_0200.json.gz.enc
```
It lists what will change, asks for `yes`, saves the current data first
(`/var/backups/captains-portal/app/before-restore_*`), restores, and restarts the API.
It needs the same `BACKUP_ENCRYPTION_KEY` as when the backup was made, so **keep that key safe
outside the server too** (e.g. in your password manager): without it the backups can't be opened.

If the server itself is lost: create a new one with steps 2–6 above (same `BACKUP_ENCRYPTION_KEY`),
then restore the latest backup from Drive with `app-restore.sh`. No Atlas import needed.

On your own computer you can also restore into any MongoDB with
`npm run backup:restore -- <file> --uri <mongodb-uri>`, or just read a backup with
`npm run backup:decrypt -- <file>`.

## Updating later
Push your changes to GitHub, then on the server:
```bash
cd /opt/captains-portal && bash deploy/deploy.sh
```

## Useful commands (run in `deploy/`)
```bash
docker compose -f docker-compose.prod.yml ps                 # status
docker compose -f docker-compose.prod.yml logs -f backend    # API logs (backup results too)
docker compose -f docker-compose.prod.yml restart backend    # restart the API
```
Never run `docker compose down -v`: `-v` deletes the **database** and the HTTPS certificates.
