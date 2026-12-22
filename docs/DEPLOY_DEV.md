# Development hosting: Vercel + Render + MongoDB Atlas

This puts the whole platform online for free while we are still building it.
For real customers, move to a server with permanent storage (see "Later" at the end).

| Part | Where | Address (example) |
|---|---|---|
| Website + dashboard (`apps/web`) | Vercel, project 1 (already live) | `https://facetra3djewel.vercel.app` |
| 360° buyer viewer (`apps/viewer`) | Vercel, project 2 | `https://facetra-viewer.vercel.app` |
| API + 3D worker (`apps/api`, `apps/worker`) | Render, one free web service | `https://facetra-api.onrender.com` |
| Job queue (Redis) | Render Key Value (free) | private, no address needed |
| Database | MongoDB Atlas (free M0) | `mongodb+srv://…` |

How it fits together:

- The website never calls Render directly. The browser calls `https://facetra3djewel.vercel.app/api/...`, and Vercel forwards it to Render (`API_PROXY_TARGET`). This keeps the login cookie working, because `vercel.app` and `onrender.com` are different sites and browsers don't share cookies between them.
- The buyer viewer calls Render directly. It uses no cookies, so it doesn't need the forwarding.

## Limits of the free plan (read once)

1. **Render sleeps after 15 minutes without visitors.** The next visit waits about 1 minute while it wakes up. Fix: step 7 (a free ping every 10 minutes).
2. **Uploaded files are wiped** whenever Render restarts or redeploys, including every time new code is pushed. Designs stay in the database, but their 3D files are gone, so re-upload them for demos. The free job queue also forgets queued work on restart.
3. **512 MB of memory.** A 9 MB STL processes fine (tested). Very large CAD files may fail.
4. **No virus scan** (ClamAV) **and no email** (SMTP). Login codes and reset codes appear in Render's **Logs** instead of an inbox.

---

## Step 0: Push the code to GitHub

Render and Vercel build from GitHub, so the new files (`render.yaml`, `infra/render/*`, `apps/viewer/vercel.json`, the `/api` forwarding) must be on the `main` branch first.

## Step 1: MongoDB Atlas (database, about 5 minutes)

1. Go to <https://www.mongodb.com/cloud/atlas/register> and sign up (free).
2. **Create** a cluster and choose **M0 Free**. Provider AWS, region **Mumbai (ap-south-1)** or **Singapore**. Name it `facetra`.
3. **Database Access** → **Add New Database User**. Username `facetra`, then **Autogenerate Secure Password** and copy the password. Role: *Read and write to any database*.
4. **Network Access** → **Add IP Address** → **Allow access from anywhere** (`0.0.0.0/0`). Render's free plan has no fixed IP, so this is required.
5. **Database** → **Connect** → **Drivers** and copy the connection string. Put the password in and add the database name `jewel3d` before the `?`:
   ```
   mongodb+srv://facetra:<PASSWORD>@facetra.xxxxx.mongodb.net/jewel3d?retryWrites=true&w=majority
   ```
   Keep this string. It is your `MONGODB_URI`.

## Step 2: Render (API + worker + queue, about 10 minutes)

1. Go to <https://dashboard.render.com> and sign up **with GitHub**. Allow access to the `jewellery-3d` repository.
2. Click **New +** → **Blueprint**, pick the repository and branch `main`. Render reads `render.yaml` and shows two resources: **facetra-api** (web service, Free) and **facetra-redis** (Key Value, Free).
3. Render asks for the values that aren't stored in git:

   | Key | Value |
   |---|---|
   | `MONGODB_URI` | the string from step 1 |
   | `APP_ORIGIN` | `https://facetra3djewel.vercel.app` (no slash at the end) |
   | `API_ORIGIN` | `https://facetra-api.onrender.com` |
   | `VIEWER_ORIGIN` | `https://facetra-viewer.vercel.app` (the address you'll create in step 3; fix it later if Vercel gives a different one) |
   | `GOOGLE_CLIENT_ID` | leave empty |

4. Click **Apply**. The first build takes about 5–8 minutes.
5. When it shows **Live**, open `https://facetra-api.onrender.com/health`. You should see `{"ok":true}`.
   - If Render gave the service a different address (e.g. `facetra-api-ab12.onrender.com`), use that address everywhere below and update `API_ORIGIN` (**facetra-api** → **Environment**).
6. **Save MASTER_KEY now:** **facetra-api** → **Environment** → `MASTER_KEY` → reveal → copy it into a password manager. It encrypts every file. If it's lost, every uploaded file is unreadable forever. Never change it once files exist.

## Step 3: Vercel, the buyer viewer (second project, about 5 minutes)

1. Vercel → **Add New…** → **Project** → import the same `jewellery-3d` repository again.
2. **Project Name:** `facetra-viewer`. **Root Directory:** `apps/viewer`. **Framework Preset:** Vite (auto-detected).
3. **Environment Variables:**

   | Key | Value |
   |---|---|
   | `VITE_API_ORIGIN` | `https://facetra-api.onrender.com` |
   | `VITE_BRAND_NAME` | `GemOrbi` |

4. **Deploy.** Note the address it gets (e.g. `https://facetra-viewer.vercel.app`). If it differs from what you entered in step 2, update `VIEWER_ORIGIN` on Render. Render redeploys by itself.

## Step 4: Vercel, the website (existing project)

1. Open the existing project (`facetra3djewel`) → **Settings** → **Environment Variables**, and add these for **Production** (and Preview if you like):

   | Key | Value |
   |---|---|
   | `NEXT_PUBLIC_API_ORIGIN` | `/api` |
   | `API_PROXY_TARGET` | `https://facetra-api.onrender.com` |
   | `NEXT_PUBLIC_VIEWER_ORIGIN` | `https://facetra-viewer.vercel.app` |
   | `NEXT_PUBLIC_BRAND_NAME` | `GemOrbi` |

2. **Deployments** → newest deployment → **⋯** → **Redeploy**. These values are baked in when the site is built, so they only take effect after a redeploy.
3. Check: `https://facetra3djewel.vercel.app/api/health` should show `{"ok":true}`. If it's slow the first time, Render was asleep.

## Step 5: Create your accounts

The live database is new and empty, so local accounts don't exist there.

1. Open `https://facetra3djewel.vercel.app/register` and sign up.
2. To make yourself platform admin, run this **on your Mac** in the repo folder. Your local `.env` supplies the other settings, and the `MONGODB_URI` you pass on the command line wins:
   ```bash
   MONGODB_URI="<the Atlas string from step 1>" pnpm make-admin you@example.com
   ```
3. Log out and log in again. You land on the admin console.
4. Login codes and password-reset codes: Render → **facetra-api** → **Logs**.

## Step 6: Test checklist

- [ ] Log in and log out.
- [ ] Upload a small STL. It goes from *Processing* to *Draft* in under a minute.
- [ ] Publish it, open the share link (viewer address) on your phone, and the ring turns in 360°.
- [ ] The WhatsApp button opens WhatsApp (set the number first in Settings → Business).
- [ ] Admin console: Users, Businesses, "Log in as".

## Step 7 (recommended): Stop Render from sleeping

Render's free plan gives 750 hours a month, enough for one service to run all month. A free ping keeps it awake, so buyers don't wait a minute and restarts (which wipe files) happen less often.

1. Sign up at <https://cron-job.org> (free).
2. **Create cronjob.** URL `https://facetra-api.onrender.com/health`, schedule **every 10 minutes**. Save.

## Step 8: Your own address (gemorbi.lkrcodeorbit.tech)

| Part | Address |
|---|---|
| Website + studio | `https://gemorbi.lkrcodeorbit.tech` |
| Buyer viewer | `https://view.gemorbi.lkrcodeorbit.tech` |

1. Vercel → website project → **Settings** → **Domains** → add `gemorbi.lkrcodeorbit.tech`. Vercel shows the DNS record it needs (a **CNAME**).
2. Vercel → viewer project → **Settings** → **Domains** → add `view.gemorbi.lkrcodeorbit.tech`.
3. At the company that manages `lkrcodeorbit.tech` DNS, add the two CNAME records exactly as Vercel shows them. If the domain's DNS is already on Vercel, Vercel adds them itself. Wait until both show **Valid Configuration**.
4. Website project → **Environment Variables**: set `NEXT_PUBLIC_SITE_URL=https://gemorbi.lkrcodeorbit.tech` and `NEXT_PUBLIC_VIEWER_ORIGIN=https://view.gemorbi.lkrcodeorbit.tech`.
5. Render → **facetra-api** → **Environment**: `APP_ORIGIN=https://gemorbi.lkrcodeorbit.tech`, `VIEWER_ORIGIN=https://view.gemorbi.lkrcodeorbit.tech`. Save (Render redeploys).
6. **Redeploy** both Vercel projects (frontend values are baked in at build time).
7. Check `https://gemorbi.lkrcodeorbit.tech/api/health`, log in, publish a design, and open its link.

After the switch, everyone logs in again (the cookie belongs to the old address), and links shared on the old viewer address stop loading their 3D model, because the API accepts only one viewer address. Re-share them.

For search: add the site to **Google Search Console** (and Bing Webmaster Tools), verify it, and submit `https://gemorbi.lkrcodeorbit.tech/sitemap.xml`.

## If something goes wrong

| What you see | Cause and fix |
|---|---|
| "Can't reach the server right now" | Render is asleep (wait 1 minute and retry) or the build failed (Render → Logs). Check `/api/health`. |
| Login works but you're sent back to login | `APP_ORIGIN` on Render doesn't exactly match the website address (https, no trailing slash). |
| Share link page says the link isn't valid | `VITE_API_ORIGIN` (viewer project) or `VIEWER_ORIGIN` (Render) is wrong. Fix it, then redeploy the viewer. |
| Design stuck on *Processing* | The worker restarted mid-job or the file is too big for 512 MB. Check Render Logs and re-upload. |
| Old designs show no 3D model | Render restarted and the free disk was wiped. Re-upload. |
| Render build fails on `pnpm install` | `pnpm-lock.yaml` is out of date. Run `pnpm install` locally, commit the lock file, push. |

## Later: going live for real customers

- **Keep files:** move Render to the Starter plan and add a **Disk** mounted at `/repo/storage`, or run `infra/docker-compose.yml` on a small VPS.
- **Keep the queue:** use a paid Key Value plan (persistent).
- **Own domain:** `yourbrand.com` on Vercel and `api.yourbrand.com` on the server. Then `NEXT_PUBLIC_API_ORIGIN=https://api.yourbrand.com`, remove `API_PROXY_TARGET`, and set `COOKIE_DOMAIN=.yourbrand.com`.
- **Email** (`SMTP_*`) for login codes, and **ClamAV** for virus scanning.
