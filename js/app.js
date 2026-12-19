/* Router and pages. All content comes from content.json (edited on the admin page). */
(async function () {
  const P = window.PROFILE = await fetch("content.json", { cache: "no-cache" }).then((r) => r.json());
  const view = document.getElementById("view");
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => window.MD.esc(String(s ?? ""));
  const PASTELS = ["var(--mint)", "var(--yellow)", "var(--lilac)", "var(--sky)", "var(--peach)"];

  const ICONS = {
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/></svg>',
    rocket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M14.5 4.5C17 2 21 3 21 3s1 4-1.5 6.5L13 16l-5-5 6.5-6.5ZM8 11l-3 1 2 2M13 16l-1 3-2-2"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/></svg>'
  };
  const iconFor = (text, i) => {
    const t = (text || "").toLowerCase();
    if (/econ|financ|money|market/.test(t)) return ICONS.chart;
    if (/cod|tech|program|web|app/.test(t)) return ICONS.code;
    if (/entrepre|startup|business|found/.test(t)) return ICONS.rocket;
    if (/compet|olymp|award|quiz/.test(t)) return ICONS.trophy;
    return ICONS.spark;
  };

  /* ---------------- pages ---------------- */
  const pages = {
    home() {
      return `
      <section class="hero">
        <div>
          <span class="hello">${P.photo ? `<img class="avatar-sm" src="${esc(P.photo)}" alt="">` : ""}<span class="wave">👋</span> Hi, I'm ${esc(P.name.split(" ")[0])}</span>
          <h1>${esc(P.name)}</h1>
          <p class="role">${esc(P.role)}</p>
          <p class="tagline">${esc(P.tagline)}</p>
          <div class="cta">
            <a class="btn" href="#/about">About me →</a>
            <a class="btn ghost" href="#/projects">See projects</a>
          </div>
        </div>
        ${window.Board.markup(P)}
      </section>
      ${P.bio ? `<p class="bio">${esc(P.bio)}</p>` : ""}
      ${(P.stats || []).length ? `<section class="stats">
        ${(P.stats || []).map((s) => `<div class="stat"><b data-count="${esc(s.value)}">${/^\d/.test(s.value) ? "0" : esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join("")}
      </section>` : ""}
      <h2 class="section-title">What I'm into</h2>
      <section class="focus">
        ${(P.focus || []).map((f, i) => `<div class="card"><div class="ico" style="background:${PASTELS[i % 5]}">${iconFor(f.title, i)}</div><h3>${f.title}</h3><p>${f.text}</p></div>`).join("")}
      </section>
      <section class="split">
        <div class="card" id="feat-project">${featuredProject()}</div>
        <div class="card" id="latest"><h3>Latest post</h3><p class="muted">Loading…</p></div>
      </section>`;
    },

    about() {
      return `
      <section class="page-head"><h2>About <span class="hl">me</span></h2></section>
        <div class="about-grid">
          <div class="card story">${(P.story || []).map((s) => `<p>${s}</p>`).join("")}</div>
          <div class="card">
            ${P.photo ? `<figure class="portrait"><img src="${esc(P.photo)}" alt="Photo of ${esc(P.name)}" width="480" height="480"></figure>` : ""}
            <h3 class="label">Quick facts</h3>
            <dl class="facts">${(P.facts || []).map((f) => `<dt>${f.label}</dt><dd>${f.value}</dd>`).join("")}</dl>
            <h3 class="label">Find me</h3>
            <div class="links">${(P.links || []).map((l) => `<a class="chip" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join("")}
              ${P.email ? `<a class="chip" href="mailto:${esc(P.email)}">Email ↗</a>` : ""}</div>
          </div>
        </div>`;
    },

    projects() {
      return `
      <section class="page-head"><h2>Things I've <span class="hl">built</span></h2><p>Projects, initiatives and experiments.</p></section>
      <section class="grid">
        ${(P.projects || []).length ? "" : `<p class="muted">Projects coming soon.</p>`}
        ${(P.projects || []).map((p, i) => {
          const media = (p.media || []).filter(Boolean);
          const hasPhoto = media.some((m) => !window.Gallery.isPdf(m));
          return `<div class="card project${p.link ? " linked" : ""}">
            ${hasPhoto
              ? `<div class="band band-photo">${window.Gallery.html(media, p.name, "g-cover")}${p.metric ? `<span class="metric">${esc(p.metric)}</span>` : ""}</div>`
              : `<div class="band" style="background:${PASTELS[i % 5]}"><div class="ico">${iconFor(p.name + " " + (p.tags || []).join(" "), i)}</div>${p.metric ? `<span class="metric">${esc(p.metric)}</span>` : ""}</div>`}
            <div class="body">
              <h3>${esc(p.name)}</h3>
              <p>${esc(p.desc)}</p>
              <div class="tags">${(p.tags || []).map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>
              ${hasPhoto ? "" : window.Gallery.html(media, p.name)}
              ${p.link ? `<a class="visit" href="${esc(p.link)}" target="_blank" rel="noopener">Visit ↗</a>` : ""}
            </div>
          </div>`;
        }).join("")}
      </section>`;
    },

    achievements() {
      return `
      <section class="page-head"><h2><span class="hl">Achievements</span></h2><p>Milestones so far, newest first.</p></section>
      <section class="timeline">
        ${(P.achievements || []).length ? "" : `<p class="muted">Coming soon.</p>`}
        ${(P.achievements || []).map((a) => `
          <div class="ach">
            <span class="badge">🏆</span>
            <div class="card">
              <span class="chip">${esc(a.year)}</span>
              <h3>${esc(a.title)}</h3>
              <p>${esc(a.detail)}</p>
              ${window.Gallery.html(a.media, a.title)}
            </div>
          </div>`).join("")}
      </section>`;
    },

    blog(slug) {
      if (slug) return `<article class="post card" id="post"><p class="muted">Loading post…</p></article>
        <p style="text-align:center"><a href="#/blog" class="btn ghost">← All posts</a></p>`;
      return `
      <section class="page-head"><h2>The <span class="hl">blog</span></h2><p>Notes on economics, money, startups and code.</p></section>
      <section id="posts" class="posts"><p class="muted">Loading…</p></section>`;
    },

    admin() { return window.Admin.render(); }
  };

  function featuredProject() {
    const p = (P.projects || [])[0];
    if (!p) return `<h3>Featured project</h3><p class="muted">Coming soon.</p>`;
    return `<h3>Featured project</h3><a class="feature-link" href="#/projects"><b>${esc(p.name)}</b><p>${esc(p.desc)}</p></a>`;
  }

  /* ---------------- after-render hooks ---------------- */
  const after = {
    home() {
      window.Board.mount(document.getElementById("board"));
      loadPosts().then((list) => {
        const el = $("#latest");
        if (!el) return;
        const p = list[0];
        el.innerHTML = `<h3>Latest post</h3>` + (p
          ? `<a class="feature-link" href="#/blog/${p.slug}"><b>${esc(p.title)}</b><p>${fmtDate(p.date)} · ${esc(p.summary || "")}</p></a>`
          : `<p class="muted">No posts yet.</p>`);
      }).catch(() => {});
    },
    admin(sub) { window.Admin.mount(sub); },
    blog(slug) {
      if (slug) return showPost(slug);
      loadPosts().then((list) => {
        const el = $("#posts");
        if (!el) return;
        el.innerHTML = list.length ? list.map((p) => `
          <a class="card post-row${p.cover ? " with-cover" : ""}" href="#/blog/${p.slug}">
            <span class="date">${fmtDate(p.date)}</span>
            <div><h3>${esc(p.title)}</h3><p>${esc(p.summary || "")}</p>
            <div class="tags">${(p.tags || "").split(",").filter((t) => t.trim()).map((t) => `<span class="chip">${esc(t.trim())}</span>`).join("")}</div></div>
            ${p.cover ? `<img class="row-cover" src="${esc(p.cover)}" alt="" loading="lazy">` : ""}
          </a>`).join("") : `<p class="muted">No posts yet.</p>`;
        window.Fx.page("blog", el);
      }).catch(() => { $("#posts").innerHTML = offlineMsg(); });
    }
  };

  /* ---------------- blog loading ---------------- */
  let postCache = null;
  window.App = { clearPosts: () => { postCache = null; } };
  async function loadPosts() {
    if (postCache) return postCache;
    // Posts are listed in posts/index.json (kept by the admin page). Posts added another way,
    // e.g. with Pages CMS, are found by asking GitHub which .md files are in posts/.
    const fromIndex = fetch("posts/index.json", { cache: "no-cache" }).then((r) => r.json()).catch(() => []);
    const fromRepo = fetch("https://api.github.com/repos/aarnav-great/personal-website/contents/posts?ref=main")
      .then((r) => (r.ok ? r.json() : [])).then((files) => files.filter((f) => /\.md$/.test(f.name)).map((f) => f.name.replace(/\.md$/, ""))).catch(() => []);
    const slugs = [...new Set([...(await fromIndex), ...(await fromRepo)])];
    const list = (await Promise.all(slugs.map(async (slug) => {
      const r = await fetch(`posts/${slug}.md`, { cache: "no-cache" }).catch(() => null);
      if (!r || !r.ok) return null; // not published yet
      const { meta, body } = window.MD.frontMatter(await r.text());
      return { slug, body, ...meta };
    }))).filter(Boolean);
    list.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    return (postCache = list);
  }

  async function showPost(slug) {
    const el = $("#post");
    try {
      const p = (await loadPosts()).find((x) => x.slug === slug);
      if (!p) { el.innerHTML = "<h2>Post not found</h2>"; return; }
      document.title = `${p.title} — ${P.name}`;
      el.innerHTML = `${p.cover ? `<img class="post-cover" src="${esc(p.cover)}" alt="${esc(p.title)}">` : ""}<div class="post-meta">${fmtDate(p.date)} · ${readTime(p.body)} min read</div><h1>${esc(p.title)}</h1>${window.MD.render(p.body)}`;
    } catch { el.innerHTML = offlineMsg(); }
  }

  const offlineMsg = () => `<p class="muted">Couldn't load posts. If you opened the file directly, run a local server instead (see README).</p>`;
  const fmtDate = (d) => d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
  const readTime = (s) => Math.max(1, Math.round(s.split(/\s+/).length / 200));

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
    document.title = name === "home" ? `${P.name} | Portfolio & Blog` : `${name[0].toUpperCase() + name.slice(1)} — ${P.name}`;
    scrollTo(0, 0);
    after[name] && after[name](sub);
    if (name !== "admin" && name !== "blog") window.Fx.page(name, view);
    // Owner shortcuts: a floating quick-add button while signed in.
    const fab = { blog: ["new-post", "+ New post"], achievements: ["new-achievement", "+ Add achievement"] }[name];
    if (fab && !sub && window.Admin.isOwner()) view.insertAdjacentHTML("beforeend", `<a class="btn fab" href="#/admin/${fab[0]}">${fab[1]}</a>`);
  }

  let first = true;
  function onRoute() {
    $("#menu").classList.remove("open");
    if (first) { first = false; render(); return; }
    window.Rain.play(render);
  }

  /* ---------------- start ---------------- */
  $("#brand-name").textContent = P.name;
  $("#foot-name").textContent = P.name;
  $("#year").textContent = new Date().getFullYear();
  $("#burger").addEventListener("click", () => $("#menu").classList.toggle("open"));
  document.addEventListener("click", (e) => { if (!e.target.closest("#menu, #burger")) $("#menu").classList.remove("open"); });
  window.Rain.init();
  window.Fx.init();
  addEventListener("hashchange", onRoute);
  await window.Fx.intro();
  onRoute();
})();
