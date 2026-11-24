# Deploying to a server (DigitalOcean Droplet)

One small server runs everything with Docker: the API, the web app, and Caddy in front of them for
automatic HTTPS. The database stays on MongoDB Atlas.

```
browser ──HTTPS──▶ Caddy (:443) ──/api/*──▶ backend  (Express, :5000)
                                 └─ else ──▶ frontend (Next.js, :3000)
```

## 1. Before you start
- **A domain** (or subdomain) such as `portal.your-club.com`. HTTPS needs one, and phone
  notifications and "Install app" only work over HTTPS.
- **New secrets.** The old Atlas password and `JWT_SECRET` were exposed: change the Atlas password
  and set a new long random `JWT_SECRET` (everyone signs in again once).
- **Resend account** (free, https://resend.com) for the backup e-mail, because Droplets block
  SMTP ports 25/465/587. Sign up with the same address as `BACKUP_EMAIL_TO` and create an API key.

## 2. Create the Droplet
DigitalOcean → Create → Droplet:
- Image **Ubuntu 24.04 LTS**, size **Basic, 1 GB RAM**, region **Bangalore** or **Singapore**.
- Authentication: **SSH key**.
- Optional: enable weekly Droplet backups.

## 3. Point the domain at it
At your domain registrar, add an **A record**: `portal` (or `@`) → the Droplet's IP address.

## 4. Allow the server in MongoDB Atlas
Atlas → Network Access → Add IP Address → the Droplet's IP.

## 5. Set up the server (once)
```bash
ssh root@YOUR_SERVER_IP
git clone https://github.com/farazahmed879/captains-portal.git /opt/captains-portal
cd /opt/captains-portal
bash deploy/setup-server.sh
```
For a private repo, use a GitHub deploy key or a personal access token to clone.

## 6. Configuration files (never commit these)
```bash
cp deploy/.env.example deploy/.env       # DOMAIN and ACME_EMAIL
cp backend/.env.example backend/.env     # database, JWT, backups, push keys
nano deploy/.env
nano backend/.env
```
In `backend/.env`, keep `BACKUP_ENCRYPTION_KEY` and the `VAPID_*` keys **the same as before**
(otherwise old backups can't be opened and every phone must turn notifications on again),
and set `RESEND_API_KEY`.

## 7. Deploy
```bash
bash deploy/deploy.sh
```
The first build takes several minutes. Then open `https://YOUR_DOMAIN`.

## Updating later
Push your changes to GitHub, then on the server:
```bash
cd /opt/captains-portal && bash deploy/deploy.sh
```

## Useful commands (run in `deploy/`)
```bash
docker compose -f docker-compose.prod.yml ps                 # status
docker compose -f docker-compose.prod.yml logs -f backend    # API logs
docker compose -f docker-compose.prod.yml restart backend    # restart the API
```
Weekly backup files live in the `captains-portal_backups` Docker volume. Never run
`docker compose down -v`: `-v` deletes the backups and the HTTPS certificates.
