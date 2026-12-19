# Personal Website — Ledger & Logic

A techy + economic themed personal site. Plain HTML/CSS/JS: no build step, no framework.

**Features**
- Clean, cartoon-style design with **light and dark mode** (follows the system, toggle in the nav)
- Home "design board": a cursor draws and drags vector pieces (cards, chart, button, ₹ coin, note) into place; visitors can drag them too
- **Rupee rain** between pages using real RBI specimen note photos
- Pages: **Home · About · Projects · Achievements · Blog**
- **Admin page** to edit everything (below)
- Respects `prefers-reduced-motion`

## Easiest way to edit: Pages CMS (no token)
1. Go to **https://app.pagescms.org** and choose **Sign in with GitHub** (your normal GitHub login).
2. When asked, **install the Pages CMS GitHub App** and give it access to `personal-website` only.
3. Open `aarnav-great/personal-website`. You'll see:
   - **Blog posts**: **New post** to write one (title, date, tags, summary, post). Save = published.
   - **Site content**: achievements, projects, profile, links, About text, photo.
4. Press **Save**. The site updates in about a minute.

Works on your phone too. Settings for it live in `.pages.yml`.

## Other way: the built-in admin page
Go to **`yourdomain/#/admin`** (or click **Admin** in the footer).
From there you can edit **Projects, Achievements, Blog posts, and Profile**, then press **Save & publish**.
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

## Photos and certificates

Achievements, projects and blog posts can carry photos (JPG, PNG, WebP) and PDF certificates, up to 10 MB each.

- **Pages CMS:** Site content → Achievements or Projects → *Photos & certificates*. For a post, use *Cover photo*, or the image button in the editor.
- **Admin page:** open an item → *+ Add photo / PDF* → **Save & publish**. In the blog editor, use *Cover photo* or *Insert photo / PDF where the cursor is*.

Files go to `assets/uploads/<year>/`. The first photo of a project becomes its card cover. Visitors can click a photo to open it full screen; PDFs open in a new tab.
On every push, the GitHub Action (`tools/optimize_images.py`) shrinks big photos to 2000 px and removes hidden EXIF data such as GPS location.

## SEO and AI search (GEO)
- **Crawlable pages.** The site itself uses `#/` links, which Google and AI crawlers treat as one page. So `tools/build_seo.py` also writes plain HTML copies at `/about/`, `/projects/`, `/achievements/`, `/blog/` and `/blog/<slug>/`, each with its own title, description and canonical URL. Each copy has a "✨ Open the interactive version" button.
- **Structured data (JSON-LD)** on every page: Person (with awards, profiles and skills), PaisaPath as an Organization founded by you, WebSite, the page type and breadcrumbs. It is built from `content.json`, so new achievements appear automatically. The fixed wording (description, skills, city) is at the top of the "structured data" part of `tools/build_seo.py`.
- **For AI tools:** `llms.txt` (with a "Quick answers" section), and `robots.txt` that explicitly welcomes Googlebot, Bingbot, GPTBot / OAI-SearchBot (ChatGPT), Google-Extended (Gemini), ClaudeBot, PerplexityBot and Applebot.
- **Sitemap** `sitemap.xml` lists every page, with `<lastmod>` dates and photos.
- **IndexNow:** after each change the GitHub Action tells Bing (used by ChatGPT search and Copilot) and other engines which pages changed. The key file is `<32 hex characters>.txt` in the root; keep it.
- **Favicon** files (`favicon.ico`, `favicon.svg`, `apple-touch-icon.png`) give Google the icon it shows next to your name in results.
- Nothing here needs editing by hand: the GitHub Action (`.github/workflows/seo.yml`) runs `tools/build_seo.py` after every content or post change.
- `.nojekyll` makes GitHub Pages serve every file as-is.

## Run locally
The blog loads files with `fetch`, so use a local server instead of opening the file directly:
```bash
python3 -m http.server 8000    # then open http://localhost:8000
```

## Hosting on Cloudflare Pages
1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → pick this repo.
2. Framework preset **None**, build command **empty**, build output directory **`/`**. Deploy.
3. Every push to `main` (admin page, Pages CMS, the SEO Action) redeploys automatically.
4. `_headers` adds security headers and caching; `_redirects` makes `/admin` open the admin page.
   `404.html` is served for missing pages. GitHub Pages ignores these files.
5. Keep AI crawlers allowed: in the domain's **AI Crawl Control** / **Bots** settings, do not block AI bots and
   turn off Cloudflare's managed `robots.txt`, or ChatGPT, Gemini and Claude will be told to stay away.
   Keep **Rocket Loader** off (it reorders the site's scripts).

`CNAME` and `.nojekyll` are only for GitHub Pages; delete `CNAME` once GitHub Pages is turned off.

## Structure
```
index.html          page shell + rain canvas
css/style.css       all styles
content.json        ← all site content (edited by the admin page)
js/admin.js         admin panel (GitHub login, editors, publish)
js/rain.js          rupee rain transition
js/app.js           router + pages
js/fx.js            theme toggle, intro, scroll reveals, easter egg
js/board.js         the animated design board on Home
js/markdown.js      tiny Markdown renderer for posts
posts/              blog posts + index.json
```
