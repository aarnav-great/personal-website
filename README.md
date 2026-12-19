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
- `index.html` has the title, description, canonical, Open Graph / Twitter tags and **JSON-LD** (Person, WebSite, ProfilePage).
- Your name, bio, projects and post links are in plain HTML (between the `seo:static` markers), so crawlers and AI tools see them without JavaScript.
- `robots.txt`, `sitemap.xml` and `llms.txt` are in the root. Each post also gets a static page at `/blog/<slug>/`.
- `tools/build_seo.py` generates `sitemap.xml`, `llms.txt`, `blog/` and the static block from `content.json` and `posts/`.
  A GitHub Action (`.github/workflows/seo.yml`) runs it automatically after every content or post change, so you never edit those files by hand.
- `.nojekyll` makes GitHub Pages serve every file as-is.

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
js/app.js           router + pages
js/fx.js            theme toggle, intro, scroll reveals, easter egg
js/board.js         the animated design board on Home
js/markdown.js      tiny Markdown renderer for posts
posts/              blog posts + index.json
```
