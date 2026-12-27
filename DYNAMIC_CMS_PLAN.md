# Brothers FC — Dynamic News & Hero Image Upload Plan (Zero Database)

This document outlines how to make **Club News** and **Hero Background Images** fully dynamic with real image uploads on **Brothers FC (`ronishpaudel/Brother-s-F.C`)** without setting up or paying for any database.

---

## Recommended Architecture: GitHub-as-CMS + Vercel Serverless API (`$0/month`)

Because the site is already hosted on **GitHub + Vercel**, your repository itself can act as the permanent content store and image host:

1. **Dynamic Content Store (`public/content.json`)** — Stores `heroSlides`, `newsItems`, `honours`, and `notifications` in both English (`en`) and Nepali (`ne`).
2. **Uploaded Images (`public/images/uploads/`)** — Permanent, non-expiring club photos committed directly to your repo and served via Vercel's global CDN.
3. **Club Admin Page (`/admin.html`)** — A clean, password-protected upload studio where club admins can upload photos, publish/delete news, and manage hero slides from phone or desktop.
4. **Vercel Serverless Endpoints (`/api/`)** — Tiny Node functions (`api/auth.js` + `api/publish.js`) that securely authenticate the admin passcode and commit the uploaded image + updated `content.json` to GitHub via the GitHub Contents API.
5. **Auto-Deploy** — Every publish triggers Vercel's automatic build (~15–20 seconds) so all visitors worldwide see the new photos and news live, with full Git version history.

---

## Architecture Flow

```text
Club Admin (/admin.html)
   │  1. Picks photo + enters News / Hero details
   │  2. Browser resizes & compresses image (<250 KB WebP/JPEG)
   ▼
Vercel Serverless API (/api/publish.js)
   │  3. Verifies ADMIN_PASSWORD (from Vercel Env Vars)
   │  4. Commits image to public/images/uploads/<file>.jpg
   │  5. Updates public/content.json on branch `main`
   ▼
GitHub Repo (ronishpaudel/Brother-s-F.C)
   │  6. Auto-triggers Vercel production deploy (~15–20s)
   ▼
Live Website (fetches /content.json dynamically)
```

---

## Step-by-Step Implementation Plan

### Step 1 — Externalize Content to `public/content.json`
- Move `HERO_SLIDES`, `NEWS_ITEMS`, `HONOURS`, and `INITIAL_NOTIFICATIONS` from `src/data.js` into `public/content.json`.
- Update `src/main.js` to `fetch('/content.json')` on load (falling back to bundled defaults if offline).

### Step 2 — Create the Club Admin Page (`admin.html` + `src/admin.js`)
A clean mobile-first interface matching the Brothers FC red/white/black design system:
- **Login Gate**: Simple club passcode prompt verified against `/api/auth`.
- **Hero Slides Manager**:
  - Upload new hero background image (drag-and-drop or phone gallery picker)
  - Set Tag & Title (English + optional Nepali)
  - Reorder slides (Move Up / Down) or delete old slides
  - Live preview card
- **News & Notices Publisher**:
  - Upload news cover image
  - Choose Category (`Honours`, `Matchday`, `Notice`)
  - Enter Title, Date, Excerpt, Full Body (English + optional Nepali — auto-falls back to English if Nepali is left blank)
  - Toggle **"Also show in Club Notices & Breaking Toast"**
  - Edit or delete existing news articles

### Step 3 — In-Browser Image Compression
- Resize uploaded phone photos automatically using HTML5 `<canvas>` before upload:
  - Max width: `1600px`
  - Format: JPEG/WebP (`quality: 0.82`)
  - Result: crisp photos under ~200–300 KB so uploads succeed quickly on mobile data and keep page load fast.

### Step 4 — Add Vercel Serverless API Routes
Add two lightweight endpoints inside `/api/`:
- `api/auth.js`:
  - Checks submitted passcode against `process.env.ADMIN_PASSWORD` using constant-time comparison (`crypto.timingSafeEqual`).
- `api/publish.js`:
  - Verifies admin passcode header.
  - Uploads base64 image payload to `public/images/uploads/<timestamp>-<slug>.jpg` via GitHub API (`PUT /repos/{owner}/{repo}/contents/{path}`).
  - Fetches current `public/content.json` SHA and commits updated JSON.
  - Returns the commit URL and status message (`"Published! Live in ~20 seconds."`).

### Step 5 — One-Time Vercel Environment Variables
In **Vercel Dashboard → Project → Settings → Environment Variables**, add:

| Variable | Value |
| :--- | :--- |
| `ADMIN_PASSWORD` | Your secret club admin passcode |
| `GITHUB_TOKEN` | GitHub Fine-Grained PAT with **Contents: Read & Write** scoped ONLY to `ronishpaudel/Brother-s-F.C` |
| `GITHUB_REPO` | `ronishpaudel/Brother-s-F.C` |
| `GITHUB_BRANCH` | `main` |

---

## Alternative Options Comparison

| Option | How It Works | Cost | Update Speed | Best For |
| :--- | :--- | :--- | :--- | :--- |
| **Option 1: GitHub + Vercel API (Recommended)** | Commits images & `content.json` to GitHub repo | `$0` | ~15–20 sec (auto-redeploy) | Zero external services, full Git backup, custom `/admin` UI |
| **Option 2: Vercel Blob Storage** | Stores uploaded images + `content.json` in Vercel Blob | Free tier | **Instant (<1 sec)** | Instant publishing without waiting for rebuilds |
| **Option 3: Pages CMS (`pagescms.org`)** | Connects directly to GitHub via `.pages.yml` config | `$0` | ~15–20 sec | Zero backend code (admins sign in with GitHub account) |

---

## Security Notes
- Never expose `GITHUB_TOKEN` in client-side JS — it lives strictly inside Vercel Environment Variables and is only read inside `/api/*.js`.
- Scope the GitHub Fine-Grained Token strictly to the single `Brother-s-F.C` repository with **Contents: Read & Write** only.
- Validate file MIME types (`image/jpeg`, `image/png`, `image/webp`) and max payload size (`<= 2 MB` after client compression) inside `/api/publish.js`.
