/* Router, pages and small UI bits. */
(async function () {
  // All site content lives in content.json (edited from the admin page).
  const P = window.PROFILE = await fetch("content.json", { cache: "no-cache" }).then((r) => r.json());
  const esc = (s) => window.MD.esc(String(s ?? ""));
  const view = document.getElementById("view");
  const $ = (s, r = document) => r.querySelector(s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------------- pages ---------------- */
  const pages = {
    home() {
      return `
      <section class="hero">
        <div class="hero-text">
          <div class="term" id="term">
            <div class="term-bar"><span></span><span></span><span></span><em>~/${P.handle} — interactive</em></div>
            <div class="term-out"></div>
            <label class="term-in"><span class="ps">${P.handle}@ledger:~$</span><input spellcheck="false" autocomplete="off" aria-label="Terminal command" placeholder="type help"></label>
          </div>
          <h1 class="glitch" data-scramble data-text="${P.name}">${P.name}</h1>
          <p class="role">${P.role}</p>
          <p class="tagline">${P.tagline}</p>
          <div class="cta">
            <a class="btn" href="#/about">./about --me</a>
            <a class="btn ghost" href="#/about/cv">view CV ↗</a>
          </div>
        </div>
        <div class="hero-chart tilt" aria-hidden="true">
          <div class="chart-head"><span class="live">● LIVE</span> CAREER/INR <span class="chart-price"></span></div>
          <svg viewBox="0 0 400 220" preserveAspectRatio="none"></svg>
          <div class="chart-label">1D · candles refresh every second · not investment advice</div>
        </div>
      </section>
      <section class="stats">
        ${P.stats.map((s) => `<div class="stat tilt"><b data-count="${s.value}">${/^\d/.test(s.value) ? "0" : s.value}</b><span>${s.label}</span></div>`).join("")}
      </section>
      <section class="split">
        <div class="card">
          <h3><span class="hash">#</span> focus areas</h3>
          <ul class="bullets">
            ${(P.focus || []).map((f) => `<li><b>${f.title}</b> — ${f.text}</li>`).join("")}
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
            <dl class="facts">${(P.facts || []).map((f) => `<dt>${f.label}</dt><dd>${f.value}</dd>`).join("")}</dl>
            <h3><span class="hash">#</span> find me</h3>
            <div class="links">${P.links.map((l) => `<a href="${l.url}" target="_blank" rel="noopener">${l.label} ↗</a>`).join("")}
              <a href="mailto:${P.email}">Email ↗</a></div>
          </div>
        </div>
`}`;
    },

    projects() {
      return `
      <section class="page-head"><h2><span class="hash">$</span> ls ~/projects</h2></section>
      <section class="grid">
        ${P.projects.length ? "" : `<p class="muted">Projects coming soon.</p>`}
        ${P.projects.map((p, i) => `
          <${p.link ? "a" : "div"} class="card project tilt" ${p.link ? `href="${esc(p.link)}" target="_blank" rel="noopener"` : ""} style="--i:${i}">
            <div class="proj-top"><span class="file">📁 ${p.name.toLowerCase().replace(/\s+/g, "-")}/</span><span class="metric">${p.metric}</span></div>
            <h3>${p.name}</h3>
            <p>${p.desc}</p>
            <div class="tags">${(p.tags || []).map((t) => `<span>${t}</span>`).join("")}</div>
          </${p.link ? "a" : "div"}>`).join("")}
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
              <span class="stamp">UNLOCKED</span>
              <div class="sha">commit ${hash(a.title)} <span class="year">· ${a.year}</span></div>
              <h3>${a.title}</h3>
              <p>${a.detail}</p>
            </div>
          </div>`).join("")}
      </section>`;
    },

    admin() {
      return window.Admin.render();
    },

    blog(slug) {
      if (slug) {
        return `<article class="post card" id="post"><p class="muted">loading post…</p></article>
                <p><a href="#/blog" class="btn ghost">← all posts</a></p>`;
      }
      return `
      <section class="page-head"><h2><span class="hash">$</span> tail -f blog.log</h2>
        <p class="muted">Notes on economics, money, startups and code.</p></section>
      <section id="posts" class="posts"><p class="muted">loading…</p></section>`;
    }
  };

  /* ---------------- after-render hooks ---------------- */
  const after = {
    home() {
      window.Terminal.mount(document.getElementById("term"));
      loadPosts().then((list) => {
        const el = $("#latest");
        if (!el) return;
        const p = list[0];
        el.innerHTML = `<h3><span class="hash">#</span> latest from the blog</h3>` + (p
          ? `<a class="post-link" href="#/blog/${p.slug}"><b>${p.title}</b><span class="muted">${fmtDate(p.date)}</span><p>${p.summary || ""}</p></a>`
          : `<p class="muted">No posts yet.</p>`);
      });
    },
    admin() { window.Admin.mount(view); },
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
  window.App = { clearPosts: () => { postCache = null; }, loadPosts: () => loadPosts() };
  async function loadPosts() {
    if (postCache) return postCache;
    const idx = await fetch("posts/index.json", { cache: "no-cache" }).then((r) => r.json());
    const list = await Promise.all(idx.map(async (slug) => {
      const src = await fetch(`posts/${slug}.md`, { cache: "no-cache" }).then((r) => r.text());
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
    if (name !== "admin") window.Fx.page(name, view);
  }

  let first = true;
  function onRoute() {
    $("#menu").classList.remove("open");
    if (first) { first = false; render(); return; }
    window.Rain.play(render);
  }

  /* ---------------- bits ---------------- */
  function ticker() {
    const items = [
      ["ECONOMICS", "+4.20%"], ["PYTHON", "+3.10%"], ["JAVASCRIPT", "+2.60%"], ["PHP", "+1.40%"],
      ["MYSQL", "+1.90%"], ["ENTREPRENEURSHIP", "+5.00%"], ["PAISAPATH", "+8.00%"], ["OLYMPIADS", "+2.25%"],
      ["CURIOSITY", "+∞"], ["COMPOUNDING", "+12.0%"]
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
  window.Fx.init();
  addEventListener("hashchange", onRoute);

  window.Boot.run().then(() => {
    document.getElementById("site").hidden = false;
    onRoute();
  });
})();
