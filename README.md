# Personal Website — Ledger & Logic

A techy + economic themed personal site. Plain HTML/CSS/JS: no build step, no framework.

**Features**
- **CLI boot animation** before the site loads (click or press any key to skip)
- **Rupee rain transition**: ₹10–₹500 notes and coins fall between page switches
- Pages: **Home · About · Projects · Achievements · Blog**
- **About** has two views: *For everyone* (story, quick facts, a joke balance sheet) and *Professional (CV)*
- **Download CV**: a camera-style "screenshot" animation, then a real PDF (A4) download
- **Rupee rain** draws real-style ₹10–₹500 notes (front + back with each note's monument) and ₹1/₹2/₹5/₹10 coins; real photos can be dropped into `assets/notes/`
- **Interactive terminal** on Home: `help`, `tax 1500000`, `compound 100000 12 10`, `sudo hire-me`, `money`, `chai`…
- Live candlestick chart, faint digit-matrix background, custom cursor, magnetic buttons, 3D tilt cards, ₹ coin burst on every click
- Scroll reveals, count-up stats, achievements stamp **UNLOCKED** as they appear
- **Exploration meter**: visit all 5 pages to unlock the *Full Audit* jackpot. Konami code (↑↑↓↓←→←→BA) = infinite liquidity
- Respects `prefers-reduced-motion` and touch devices

## Editing the site: the admin page
Go to **`yourdomain/#/admin`** (or type `sudo admin` in the home terminal).
From there you can edit **Projects, Achievements, Blog posts, Profile and CV**, then press **Save & publish**.
Changes are saved straight into this repo and the site updates in about a minute after your host redeploys.

**Login (one time):** create a GitHub *fine-grained token*:
1. https://github.com/settings/personal-access-tokens/new
2. Repository access → **Only select repositories** → `personal-website`
3. Permissions → Repository → **Contents: Read and write**
4. Paste it into the admin login. It stays in your browser only; nobody else can log in without it.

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
index.html          shell + boot screen + rain canvas
css/style.css       all styles
content.json        ← all site content (edited by the admin page)
js/admin.js         admin panel (GitHub login, editors, publish)
js/boot.js          CLI boot animation
js/rain.js          rupee rain transition
js/cv.js            CV sheet, screenshot animation, PDF export
js/app.js           router + pages
js/fx.js            cursor, background, tilt, reveals, explorer, easter eggs
js/terminal.js      interactive home terminal
js/markdown.js      tiny Markdown renderer for posts
js/vendor/          html2canvas + jsPDF (bundled, MIT)
posts/              blog posts + index.json
```
