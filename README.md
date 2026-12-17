# Personal Website — Ledger & Logic

A techy + economic themed personal site. Plain HTML/CSS/JS: no build step, no framework.

**Features**
- Clean, cartoon-style design with **light and dark mode** (follows the system, toggle in the nav)
- Home hero: a cartoony credit card that shakes and bursts into coins, notes and interest icons; coins fly into the nav ₹ logo, icons land in "What I'm into". Tap it to replay.
- **Rupee rain** between pages using real RBI specimen note photos
- Pages: **Home · About (Story / CV) · Projects · Achievements · Blog**
- **Download CV** as PDF, with a camera-snap animation
- **Admin page** to edit everything (below)
- Respects `prefers-reduced-motion`

## Editing the site: the admin page
Go to **`yourdomain/#/admin`** (or click **Admin** in the footer).
From there you can edit **Projects, Achievements, Blog posts, Profile and CV**, then press **Save & publish**.
Changes are saved straight into this repo and the site updates in about a minute after your host redeploys.

**Login (one time):** create a GitHub *fine-grained token*:
1. https://github.com/settings/personal-access-tokens/new
2. Repository access → **Only select repositories** → `personal-website`
3. Permissions → Repository → **Contents: Read and write**
4. Paste it into the admin login. It stays in your browser only; nobody else can log in without it.

**Password login (for your phone):** once logged in with the token, open the **🔑 Password** tab and set a password (10+ characters).
The token is encrypted with that password (PBKDF2 + AES-GCM) and saved as `admin-lock.json`; on any device you then just type the password.
`admin-lock.json` is public, so use a strong password. If you regenerate the token, set the password again.

**Quick add:** while logged in, the Blog and Achievements pages show a **+ New post** / **+ Add achievement** button.

**Photo:** `assets/me.jpg` (square, ~480px). Change the path in Admin → Profile.

All content lives in **`content.json`**; blog posts are Markdown files in `posts/`.
You can still edit these by hand (or with `./new-post.sh "Title"`) if you prefer.

## Run locally
The blog loads files with `fetch`, so use a local server instead of opening the file directly:
```bash
python3 -m http.server 8000    # then open http://localhost:8000
```

## Hosting (private repo)
GitHub Pages from a private repo needs a paid GitHub plan. Free alternatives that work with
private repos: **Cloudflare Pages**, **Netlify** or **Vercel**. Connect the repo, leave the build
command empty and set the output directory to `/`.

## Structure
```
index.html          page shell + rain canvas
css/style.css       all styles
content.json        ← all site content (edited by the admin page)
js/admin.js         admin panel (GitHub login, editors, publish)
js/rain.js          rupee rain transition
js/cv.js            CV sheet, screenshot animation, PDF export
js/app.js           router + pages
js/fx.js            theme toggle, intro, scroll reveals, easter egg
js/vault.js         the bursting credit-card animation on Home
js/markdown.js      tiny Markdown renderer for posts
js/vendor/          html2canvas + jsPDF (bundled, MIT)
posts/              blog posts + index.json
```
