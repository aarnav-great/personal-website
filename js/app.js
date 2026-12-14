/* Router, pages and small UI bits. */
(function () {
  const P = window.PROFILE;
  const view = document.getElementById("view");
  const $ = (s, r = document) => r.querySelector(s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------------- pages ---------------- */
  const pages = {
    home() {
      const candles = candleSVG();
      return `
      <section class="hero">
        <div class="hero-text">
          <div class="term">
            <div class="term-bar"><span></span><span></span><span></span><em>~/${P.handle}</em></div>
            <pre id="hero-term"></pre>
          </div>
          <h1 class="glitch" data-text="${P.name}">${P.name}</h1>
          <p class="role">${P.role}</p>
          <p class="tagline">${P.tagline}</p>
          <div class="cta">
            <a class="btn" href="#/about">./about --me</a>
            <a class="btn ghost" href="#/about/cv">view CV ↗</a>
          </div>
        </div>
        <div class="hero-chart" aria-hidden="true">${candles}<div class="chart-label">CAREER/INR · 1D · ▲ compounding</div></div>
      </section>
      <section class="stats">
        ${P.stats.map((s) => `<div class="stat"><b>${s.value}</b><span>${s.label}</span></div>`).join("")}
      </section>
      <section class="split">
        <div class="card">
          <h3><span class="hash">#</span> what I do</h3>
          <ul class="bullets">
            <li><b>Corporate law</b> — Companies Act, 2013, ROC/MCA, board processes</li>
            <li><b>Taxation</b> — Income-tax Act, 2025, assessments &amp; planning</li>
            <li><b>Economics</b> — markets, policy and how money actually moves</li>
            <li><b>Technology</b> — tools that make compliance boringly reliable</li>
          </ul>
        </div>
        <div class="card" id="latest">
          <h3><span class="hash">#</span> latest from the blog</h3>
          <p class="muted">loading…</p>
        </div>
      </section>`;
    },

    about(sub) {
      const cv = sub === "cv";
      return `
      <section class="page-head">
        <h2><span class="hash">$</span> cat about.md</h2>
        <div class="toggle" role="tablist">
          <a href="#/about" class="${cv ? "" : "on"}" role="tab">🙂 For everyone</a>
          <a href="#/about/cv" class="${cv ? "on" : ""}" role="tab">💼 Professional (CV)</a>
        </div>
      </section>
      ${cv ? `
        <div class="cv-actions">
          <span class="muted">A one-page résumé. Hit download to snap it as a PDF.</span>
          <button class="btn" id="cv-dl">⬇ Download CV (PDF)</button>
        </div>
        <div class="cv-frame"><i></i><i></i><i></i><i></i>${window.CV.sheet()}</div>
      ` : `
        <div class="about-grid">
          <div class="card story">${P.story.map((s) => `<p>${s}</p>`).join("")}</div>
          <div class="card">
            <h3><span class="hash">#</span> quick facts</h3>
            <dl class="facts">${P.fun.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>
            <h3><span class="hash">#</span> find me</h3>
            <div class="links">${P.links.map((l) => `<a href="${l.url}" target="_blank" rel="noopener">${l.label} ↗</a>`).join("")}
              <a href="mailto:${P.email}">Email ↗</a></div>
          </div>
        </div>
        <div class="balance card">
          <h3><span class="hash">#</span> personal balance sheet <span class="muted">(as at today)</span></h3>
          <table>
            <thead><tr><th>Liabilities</th><th>₹</th><th>Assets</th><th>₹</th></tr></thead>
            <tbody>
              <tr><td>Unread books</td><td>42</td><td>Curiosity (non-depreciating)</td><td>∞</td></tr>
              <tr><td>Half-finished side projects</td><td>17</td><td>Professional qualifications</td><td>2</td></tr>
              <tr><td>Open browser tabs</td><td>96</td><td>Goodwill (self-generated, not recognised)</td><td>—</td></tr>
              <tr class="tot"><td>Total</td><td>155</td><td>Total</td><td>∞</td></tr>
            </tbody>
          </table>
        </div>`}`;
    },

    projects() {
      return `
      <section class="page-head"><h2><span class="hash">$</span> ls ~/projects</h2></section>
      <section class="grid">
        ${P.projects.map((p, i) => `
          <a class="card project" href="${p.link}" target="_blank" rel="noopener" style="--i:${i}">
            <div class="proj-top"><span class="file">📁 ${p.name.toLowerCase().replace(/\s+/g, "-")}/</span><span class="metric">${p.metric}</span></div>
            <h3>${p.name}</h3>
            <p>${p.desc}</p>
            <div class="tags">${p.tags.map((t) => `<span>${t}</span>`).join("")}</div>
          </a>`).join("")}
      </section>`;
    },

    achievements() {
      return `
      <section class="page-head"><h2><span class="hash">$</span> git log --achievements</h2></section>
      <section class="timeline">
        ${P.achievements.map((a, i) => `
          <div class="commit" style="--i:${i}">
            <span class="dot"></span>
            <div class="card">
              <div class="sha">commit ${hash(a.title)} <span class="year">· ${a.year}</span></div>
              <h3>${a.title}</h3>
              <p>${a.detail}</p>
            </div>
          </div>`).join("")}
      </section>`;
    },

    blog(slug) {
      if (slug) {
        return `<article class="post card" id="post"><p class="muted">loading post…</p></article>
                <p><a href="#/blog" class="btn ghost">← all posts</a></p>`;
      }
      return `
      <section class="page-head"><h2><span class="hash">$</span> tail -f blog.log</h2>
        <p class="muted">Notes on law, tax, markets and code.</p></section>
      <section id="posts" class="posts"><p class="muted">loading…</p></section>`;
    }
  };

  /* ---------------- after-render hooks ---------------- */
  const after = {
    home() {
      typeHero();
      loadPosts().then((list) => {
        const el = $("#latest");
        if (!el) return;
        const p = list[0];
        el.innerHTML = `<h3><span class="hash">#</span> latest from the blog</h3>` + (p
          ? `<a class="post-link" href="#/blog/${p.slug}"><b>${p.title}</b><span class="muted">${fmtDate(p.date)}</span><p>${p.summary || ""}</p></a>`
          : `<p class="muted">No posts yet.</p>`);
      });
    },
    about(sub) {
      if (sub === "cv") $("#cv-dl").addEventListener("click", (e) => window.CV.download(e.currentTarget));
    },
    blog(slug) {
      if (slug) return showPost(slug);
      loadPosts().then((list) => {
        const el = $("#posts");
        if (!el) return;
        el.innerHTML = list.length ? list.map((p) => `
          <a class="card post-row" href="#/blog/${p.slug}">
            <span class="date">${fmtDate(p.date)}</span>
            <div><h3>${p.title}</h3><p>${p.summary || ""}</p>
            <div class="tags">${(p.tags || "").split(",").filter(Boolean).map((t) => `<span>${t.trim()}</span>`).join("")}</div></div>
          </a>`).join("") : `<p class="muted">No posts yet.</p>`;
      }).catch(() => { $("#posts").innerHTML = offlineMsg(); });
    }
  };

  /* ---------------- blog loading ---------------- */
  let postCache = null;
  async function loadPosts() {
    if (postCache) return postCache;
    const idx = await fetch("posts/index.json", { cache: "no-cache" }).then((r) => r.json());
    const list = await Promise.all(idx.map(async (slug) => {
      const src = await fetch(`posts/${slug}.md`).then((r) => r.text());
      const { meta, body } = window.MD.frontMatter(src);
      return { slug, body, ...meta };
    }));
    list.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    return (postCache = list);
  }

  async function showPost(slug) {
    const el = $("#post");
    try {
      const p = (await loadPosts()).find((x) => x.slug === slug);
      if (!p) { el.innerHTML = "<h2>404 — post not found</h2>"; return; }
      document.title = `${p.title} — ${P.name}`;
      el.innerHTML = `<div class="post-meta">${fmtDate(p.date)} · ${readTime(p.body)} min read</div>
        <h1>${p.title}</h1>${window.MD.render(p.body)}`;
    } catch { el.innerHTML = offlineMsg(); }
  }

  const offlineMsg = () => `<p class="muted">Couldn't load posts. If you opened the file directly, run a local server instead (see README).</p>`;
  const fmtDate = (d) => d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
  const readTime = (s) => Math.max(1, Math.round(s.split(/\s+/).length / 200));
  const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(16).padStart(7, "0").slice(0, 7);

  /* ---------------- router ---------------- */
  function parse() {
    const parts = location.hash.replace(/^#\/?/, "").split("/");
    const name = pages[parts[0]] ? parts[0] : "home";
    return { name, sub: parts[1] ? decodeURIComponent(parts[1]) : undefined };
  }

  function render() {
    const { name, sub } = parse();
    view.innerHTML = `<div class="page">${pages[name](sub)}</div>`;
    document.querySelectorAll("#menu a").forEach((a) => a.classList.toggle("on", a.dataset.route === name));
    document.title = `${P.name} — ${name[0].toUpperCase() + name.slice(1)}`;
    scrollTo(0, 0);
    after[name] && after[name](sub);
  }

  let first = true;
  function onRoute() {
    $("#menu").classList.remove("open");
    if (first) { first = false; render(); return; }
    window.Rain.play(render);
  }

  /* ---------------- bits ---------------- */
  async function typeHero() {
    const el = $("#hero-term");
    if (!el) return;
    for (const line of P.heroLines) {
      const row = document.createElement("div");
      row.innerHTML = `<span class="ps">${P.handle}@ledger:~$</span> `;
      el.appendChild(row);
      const span = document.createElement("span");
      row.appendChild(span);
      for (const ch of line) { if (!document.body.contains(el)) return; span.textContent += ch; await sleep(22); }
      await sleep(260);
    }
    const c = document.createElement("div");
    c.innerHTML = `<span class="ps">${P.handle}@ledger:~$</span> <span class="cursor">▋</span>`;
    el.appendChild(c);
  }

  function candleSVG() {
    const n = 26, w = 400, h = 220;
    let price = 100, out = "";
    for (let i = 0; i < n; i++) {
      const open = price;
      price = Math.max(20, price + (Math.random() - 0.38) * 14);
      const close = price, hi = Math.max(open, close) + Math.random() * 6, lo = Math.min(open, close) - Math.random() * 6;
      const y = (v) => h - ((v - 40) / 220) * h;
      const x = 10 + i * ((w - 20) / n), up = close >= open;
      out += `<g class="${up ? "up" : "dn"}" style="--i:${i}">
        <line x1="${x + 5}" x2="${x + 5}" y1="${y(hi)}" y2="${y(lo)}"/>
        <rect x="${x}" width="10" y="${y(Math.max(open, close))}" height="${Math.max(2, Math.abs(y(open) - y(close)))}"/></g>`;
    }
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${out}</svg>`;
  }

  function ticker() {
    const items = [
      ["CURIOSITY", "+4.20%"], ["CHAI/INR", "+0.75%"], ["SLEEP", "-2.10%"], ["COMMITS", "+12.0%"],
      ["DUE-DATES-MISSED", "-100%"], ["COMPOUNDING", "+∞"], ["DEBUGGING", "-0.30%"], ["READING", "+3.14%"],
      ["SIDE-PROJECTS", "+8.00%"], ["DR=CR", "0.00%"]
    ];
    const html = items.map(([k, v]) => `<span><b>${k}</b> <i class="${v.startsWith("-") ? "dn" : "up"}">${v.startsWith("-") ? "▼" : "▲"} ${v}</i></span>`).join("");
    $("#ticker").innerHTML = html + html;
  }

  /* ---------------- start ---------------- */
  document.getElementById("brand-name").textContent = P.handle;
  document.getElementById("foot-name").textContent = P.name;
  document.getElementById("year").textContent = new Date().getFullYear();
  $("#burger").addEventListener("click", () => $("#menu").classList.toggle("open"));
  ticker();
  window.Rain.init();
  addEventListener("hashchange", onRoute);

  window.Boot.run().then(() => {
    document.getElementById("site").hidden = false;
    onRoute();
  });
})();
