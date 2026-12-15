/* Admin panel (#/admin): edit content.json and blog posts, save straight to GitHub.
   Login = a fine-grained GitHub token that can only write to this one repo.
   The token stays in this browser (session, or this device if "remember" is ticked). */
window.Admin = (function () {
  const REPO = { owner: "aarnav-great", repo: "personal-website", branch: "main" };
  const API = `https://api.github.com/repos/${REPO.owner}/${REPO.repo}`;
  const TOKEN_URL = "https://github.com/settings/personal-access-tokens/new";
  const esc = (s) => window.MD.esc(String(s ?? ""));
  const clone = (o) => JSON.parse(JSON.stringify(o));

  let token = sessionStorage.getItem("gh_token") || localStorage.getItem("gh_token");
  let root, state = null, contentSha = null, dirty = false, tab = "projects";
  let posts = null, postIndexSha = null, editing = null; // blog state

  /* ---------------- GitHub API ---------------- */
  async function gh(path, opts = {}) {
    const r = await fetch(API + path, {
      ...opts,
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(opts.headers || {}) }
    });
    if (!r.ok) {
      const body = await r.json().catch(() => ({}));
      const err = new Error(body.message || r.statusText);
      err.status = r.status;
      throw err;
    }
    return r.status === 204 ? null : r.json();
  }
  const b64encode = (text) => {
    const bytes = new TextEncoder().encode(text);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  const b64decode = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\n/g, "")), (c) => c.charCodeAt(0)));

  async function readFile(path) {
    const j = await gh(`/contents/${encodeURI(path)}?ref=${REPO.branch}&t=${Date.now()}`);
    return { text: b64decode(j.content), sha: j.sha };
  }
  async function writeFile(path, text, message, sha) {
    const j = await gh(`/contents/${encodeURI(path)}`, {
      method: "PUT",
      body: JSON.stringify({ message, content: b64encode(text), branch: REPO.branch, ...(sha ? { sha } : {}) })
    });
    return j.content.sha;
  }
  async function deleteFile(path, message, sha) {
    await gh(`/contents/${encodeURI(path)}`, { method: "DELETE", body: JSON.stringify({ message, sha, branch: REPO.branch }) });
  }

  /* ---------------- what can be edited ---------------- */
  const F = (key, label, type = "text", extra = {}) => ({ key, label, type, ...extra });
  const TABS = {
    projects: { label: "Projects", fields: [
      F("projects", "Projects", "list", {
        title: (it) => it.name || "Untitled project",
        blank: () => ({ name: "New project", desc: "", tags: [], link: "", metric: "" }),
        fields: [F("name", "Name"), F("desc", "Description", "textarea"), F("tags", "Tags (comma separated)", "tags"),
          F("link", "Link (optional URL)"), F("metric", "Highlight (e.g. Founder, 500+ users)")]
      })] },
    achievements: { label: "Achievements", fields: [
      F("achievements", "Achievements (newest first)", "list", {
        title: (it) => `${it.year || "—"} · ${it.title || "Untitled"}`,
        blank: () => ({ year: String(new Date().getFullYear()), title: "New achievement", detail: "" }),
        fields: [F("year", "Year"), F("title", "Title"), F("detail", "Details", "textarea")]
      })] },
    blog: { label: "Blog" },
    profile: { label: "Profile", fields: [
      F("name", "Name"), F("handle", "Short handle (nav bar)"), F("role", "Role line"), F("tagline", "Tagline"),
      F("location", "Location"), F("email", "Email"),
      F("links", "Links", "list", { title: (it) => it.label || "Link", blank: () => ({ label: "", url: "" }), fields: [F("label", "Label"), F("url", "URL")] }),
      F("heroLines", "Home terminal lines (one per line)", "lines"),
      F("stats", "Home stats", "list", { title: (it) => `${it.value} · ${it.label}`, blank: () => ({ value: "0", label: "" }), fields: [F("value", "Number"), F("label", "Label")] }),
      F("focus", "Focus areas (home)", "list", { title: (it) => it.title || "Area", blank: () => ({ title: "", text: "" }), fields: [F("title", "Title"), F("text", "Text")] }),
      F("story", "About me (blank line between paragraphs)", "paras"),
      F("facts", "Quick facts (about)", "list", { title: (it) => it.label || "Fact", blank: () => ({ label: "", value: "" }), fields: [F("label", "Label"), F("value", "Value")] })
    ] },
    cv: { label: "CV", fields: [
      F("summary", "Profile summary", "textarea"),
      F("experienceTitle", "Experience section heading"),
      F("experience", "Experience / initiatives", "list", {
        title: (it) => `${it.title} · ${it.org}`, blank: () => ({ title: "", org: "", period: "", points: [] }),
        fields: [F("title", "Role"), F("org", "Organisation"), F("period", "Period"), F("points", "Bullet points (one per line)", "lines")]
      }),
      F("education", "Education", "list", { title: (it) => it.title, blank: () => ({ title: "", org: "", period: "" }), fields: [F("title", "Qualification"), F("org", "School / board"), F("period", "Year")] }),
      F("skills", "Skills", "list", { title: (it) => it.group, blank: () => ({ group: "", items: [] }), fields: [F("group", "Group"), F("items", "Items (comma separated)", "tags")] }),
      F("languages", "Languages (comma separated)", "tags"),
      F("phone", "Phone (leave empty to hide)")
    ] }
  };

  /* ---------------- path helpers ---------------- */
  const getAt = (obj, path) => path.reduce((o, k) => (o == null ? o : o[k]), obj);
  const setAt = (obj, path, v) => { const last = path[path.length - 1]; getAt(obj, path.slice(0, -1))[last] = v; };
  const toValue = (type, raw) => type === "tags" ? raw.split(",").map((s) => s.trim()).filter(Boolean)
    : type === "lines" ? raw.split("\n").map((s) => s.trim()).filter(Boolean)
    : type === "paras" ? raw.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean)
    : raw;
  const toText = (type, v) => type === "tags" ? (v || []).join(", ") : type === "lines" ? (v || []).join("\n") : type === "paras" ? (v || []).join("\n\n") : (v ?? "");

  function fieldHTML(def, path) {
    const v = getAt(state, path);
    const p = esc(JSON.stringify(path));
    if (def.type === "list") {
      const items = v || [];
      return `<div class="adm-group"><div class="adm-label">${def.label}</div>
        ${items.map((it, i) => `
          <details class="adm-item" ${it.__open ? "open" : ""}>
            <summary><span>${esc(def.title(it))}</span>
              <span class="adm-tools">
                <button data-act="up" data-path='${esc(JSON.stringify([...path, i]))}' title="Move up">↑</button>
                <button data-act="down" data-path='${esc(JSON.stringify([...path, i]))}' title="Move down">↓</button>
                <button data-act="del" data-path='${esc(JSON.stringify([...path, i]))}' title="Delete">✕</button>
              </span></summary>
            ${def.fields.map((f) => fieldHTML(f, [...path, i, f.key])).join("")}
          </details>`).join("")}
        <button class="btn ghost adm-add" data-act="add" data-path='${p}' data-tab="${tab}">+ Add</button></div>`;
    }
    const big = ["textarea", "lines", "paras"].includes(def.type);
    const input = big
      ? `<textarea data-path='${p}' data-type="${def.type}" rows="${def.type === "paras" ? 7 : 3}">${esc(toText(def.type, v))}</textarea>`
      : `<input data-path='${p}' data-type="${def.type}" value="${esc(toText(def.type, v))}">`;
    return `<label class="adm-f"><span>${def.label}</span>${input}</label>`;
  }
  const findDef = (fields, path) => {
    // walk the schema alongside the path (skipping numeric indexes)
    let defs = fields, def = null;
    for (const k of path) { if (typeof k === "number") continue; def = defs.find((d) => d.key === k); defs = def && def.fields; }
    return def;
  };

  /* ---------------- screens ---------------- */
  function render() { return `<section class="adm" id="adm"><p class="muted">loading admin…</p></section>`; }

  function mount() {
    root = document.getElementById("adm");
    root.addEventListener("input", onInput);
    root.addEventListener("click", onClick);
    draw();
  }

  function draw() {
    if (!root || !document.body.contains(root)) return;
    if (!token) return drawLogin();
    if (!state) { root.innerHTML = `<p class="muted">fetching content from GitHub…</p>`; return load(); }
    const t = TABS[tab];
    root.innerHTML = `
      <div class="adm-bar">
        <h2><span class="hash">$</span> sudo admin</h2>
        <span class="muted">${REPO.owner}/${REPO.repo}</span>
        <button class="btn ghost" data-act="logout">Log out</button>
      </div>
      <nav class="adm-tabs">${Object.entries(TABS).map(([k, v]) => `<button data-act="tab" data-tab="${k}" class="${k === tab ? "on" : ""}">${v.label}</button>`).join("")}</nav>
      <div class="adm-body">${tab === "blog" ? blogHTML() : t.fields.map((f) => fieldHTML(f, [f.key])).join("")}</div>
      ${tab === "blog" ? "" : `<div class="adm-save"><span id="adm-status" class="muted">${dirty ? "● Unsaved changes" : "All changes saved"}</span>
        <button class="btn" data-act="save" ${dirty ? "" : "disabled"}>Save &amp; publish</button></div>`}`;
    if (tab === "blog" && editing) updatePreview();
  }

  function drawLogin(msg = "") {
    root.innerHTML = `
      <div class="adm-login card">
        <h2><span class="hash">$</span> sudo admin</h2>
        <p>Only the site owner can sign in. Paste your GitHub access token for <b>${REPO.owner}/${REPO.repo}</b>.</p>
        <label class="adm-f"><span>GitHub token</span><input type="password" id="adm-token" placeholder="github_pat_…" autocomplete="off"></label>
        <label class="adm-check"><input type="checkbox" id="adm-remember"> Remember on this device</label>
        <button class="btn" data-act="login">Unlock 🔓</button>
        <p class="adm-err">${esc(msg)}</p>
        <details class="adm-help"><summary>How do I get a token? (one time, 2 minutes)</summary>
          <ol>
            <li>Open <a href="${TOKEN_URL}" target="_blank" rel="noopener">GitHub → Fine-grained token</a>.</li>
            <li>Name it "website admin" and pick an expiry (e.g. 1 year).</li>
            <li>Repository access: <b>Only select repositories</b> → <b>${REPO.repo}</b>.</li>
            <li>Permissions → Repository → <b>Contents: Read and write</b>.</li>
            <li>Generate, copy, paste it here. Keep it secret, like a password.</li>
          </ol>
        </details>
      </div>`;
    const inp = root.querySelector("#adm-token");
    inp.addEventListener("keydown", (e) => e.key === "Enter" && login());
    inp.focus();
  }

  async function login() {
    const t = root.querySelector("#adm-token").value.trim();
    if (!t) return;
    token = t;
    try {
      const repo = await gh("");
      if (repo.permissions && repo.permissions.push === false) throw new Error("This token can read but not write the repo.");
      (root.querySelector("#adm-remember").checked ? localStorage : sessionStorage).setItem("gh_token", t);
      draw();
    } catch (e) {
      token = null;
      drawLogin(e.status === 401 ? "That token was rejected. Check you copied all of it." : e.status === 404 ? "This token can't see the repo. Give it access to " + REPO.repo + "." : e.message);
    }
  }

  function logout() {
    sessionStorage.removeItem("gh_token"); localStorage.removeItem("gh_token");
    token = null; state = null; posts = null; editing = null; dirty = false;
    draw();
  }

  async function load() {
    try {
      const f = await readFile("content.json");
      state = JSON.parse(f.text); contentSha = f.sha; dirty = false;
      draw();
    } catch (e) {
      if (e.status === 401) { logout(); return; }
      root.innerHTML = `<p class="adm-err">Couldn't load content: ${esc(e.message)}</p>`;
    }
  }

  /* ---------------- events ---------------- */
  function onInput(e) {
    const el = e.target;
    if (el.dataset.post) { editing[el.dataset.post] = el.value; editing.dirty = true; updatePreview(); return; }
    if (!el.dataset.path) return;
    const path = JSON.parse(el.dataset.path);
    setAt(state, path, toValue(el.dataset.type, el.value));
    markDirty();
    // keep a list item's heading in sync with what is typed
    const item = el.closest(".adm-item");
    if (item) {
      const itemPath = path.slice(0, -1), listDef = findDef(TABS[tab].fields, itemPath.slice(0, -1));
      if (listDef && listDef.title) item.querySelector("summary > span").textContent = listDef.title(getAt(state, itemPath));
    }
  }

  function markDirty() {
    dirty = true;
    const s = root.querySelector("#adm-status"), b = root.querySelector('[data-act="save"]');
    if (s) s.textContent = "● Unsaved changes";
    if (b) b.disabled = false;
  }

  async function onClick(e) {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (["up", "down", "del", "add"].includes(act)) e.preventDefault();
    const path = b.dataset.path ? JSON.parse(b.dataset.path) : null;
    if (act === "login") return login();
    if (act === "logout") return (!dirty || confirm("Discard unsaved changes?")) && logout();
    if (act === "tab") { tab = b.dataset.tab; editing = null; draw(); if (tab === "blog" && !posts) loadPosts(); return; }
    if (act === "save") return save();
    if (act === "add") {
      const list = getAt(state, path) || setAt(state, path, []) || getAt(state, path);
      const def = findDef(TABS[tab].fields, path);
      const fresh = def.blank(); Object.defineProperty(fresh, "__open", { value: true, enumerable: false });
      list.unshift(fresh);
      markDirty(); return draw();
    }
    if (act === "up" || act === "down" || act === "del") {
      const i = path[path.length - 1], list = getAt(state, path.slice(0, -1));
      if (act === "del") { if (!confirm("Delete this item?")) return; list.splice(i, 1); }
      else { const j = act === "up" ? i - 1 : i + 1; if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; }
      markDirty(); return draw();
    }
    // blog actions
    if (act === "new-post") { editing = { slug: null, title: "", date: new Date().toISOString().slice(0, 10), tags: "", summary: "", body: "", isNew: true }; return draw(); }
    if (act === "edit-post") { const p = posts.find((x) => x.slug === b.dataset.slug); editing = { ...p }; return draw(); }
    if (act === "back") { if (editing && editing.dirty && !confirm("Discard changes to this post?")) return; editing = null; return draw(); }
    if (act === "save-post") return savePost();
    if (act === "del-post") return delPost();
  }

  async function save() {
    const s = root.querySelector("#adm-status"), btn = root.querySelector('[data-act="save"]');
    btn.disabled = true; s.textContent = "Saving…";
    try {
      contentSha = await writeFile("content.json", JSON.stringify(state, null, 2) + "\n", `Update ${TABS[tab].label.toLowerCase()} via admin`, contentSha);
      Object.assign(window.PROFILE, clone(state));
      dirty = false;
      s.innerHTML = "✔ Saved. Live on your domain in about a minute.";
      window.Fx && window.Fx.toast("✔ Published to GitHub");
    } catch (e) {
      btn.disabled = false;
      s.innerHTML = `<span class="adm-err">${e.status === 409 ? "Someone else changed the content. Reload the page and try again." : e.status === 403 ? "This token can't write. Give it Contents: Read and write." : "Save failed: " + esc(e.message)}</span>`;
    }
  }

  /* ---------------- blog ---------------- */
  async function loadPosts() {
    try {
      const idx = await readFile("posts/index.json");
      postIndexSha = idx.sha;
      posts = await Promise.all(JSON.parse(idx.text).map(async (slug) => {
        const f = await readFile(`posts/${slug}.md`);
        const { meta, body } = window.MD.frontMatter(f.text);
        return { slug, sha: f.sha, body, title: meta.title || slug, date: meta.date || "", tags: meta.tags || "", summary: meta.summary || "" };
      }));
      posts.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    } catch (e) { posts = []; window.Fx && window.Fx.toast("Couldn't load posts: " + e.message); }
    draw();
  }

  function blogHTML() {
    if (!posts) return `<p class="muted">loading posts…</p>`;
    if (!editing) return `
      <div class="adm-bar"><span class="muted">${posts.length} post${posts.length === 1 ? "" : "s"}</span><button class="btn" data-act="new-post">+ New post</button></div>
      ${posts.map((p) => `<button class="adm-post" data-act="edit-post" data-slug="${esc(p.slug)}"><b>${esc(p.title)}</b><span class="muted">${esc(p.date)}</span></button>`).join("") || `<p class="muted">No posts yet.</p>`}`;
    return `
      <div class="adm-bar"><button class="btn ghost" data-act="back">← All posts</button><span class="muted">${editing.isNew ? "New post" : esc(editing.slug)}</span></div>
      <div class="adm-editor">
        <div>
          <label class="adm-f"><span>Title</span><input data-post="title" value="${esc(editing.title)}"></label>
          <div class="adm-row">
            <label class="adm-f"><span>Date</span><input type="date" data-post="date" value="${esc(editing.date)}"></label>
            <label class="adm-f"><span>Tags (comma separated)</span><input data-post="tags" value="${esc(editing.tags)}"></label>
          </div>
          <label class="adm-f"><span>Summary (one line)</span><input data-post="summary" value="${esc(editing.summary)}"></label>
          <label class="adm-f"><span>Post (Markdown: # heading, **bold**, *italic*, - list, [link](url))</span><textarea data-post="body" rows="18">${esc(editing.body)}</textarea></label>
          <div class="adm-save"><span id="post-status" class="muted"></span>
            ${editing.isNew ? "" : `<button class="btn ghost" data-act="del-post">Delete</button>`}
            <button class="btn" data-act="save-post">Publish post</button></div>
        </div>
        <article class="post adm-preview" id="adm-preview"></article>
      </div>`;
  }

  function updatePreview() {
    const el = root.querySelector("#adm-preview");
    if (el) el.innerHTML = `<div class="post-meta">${esc(editing.date)} · preview</div><h1>${esc(editing.title || "Untitled")}</h1>${window.MD.render(editing.body || "")}`;
  }

  const slugify = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "post";
  const oneLine = (s) => String(s || "").replace(/\s*\n\s*/g, " ").trim();

  async function savePost() {
    const st = root.querySelector("#post-status");
    if (!editing.title.trim()) { st.textContent = "Give the post a title first."; return; }
    st.textContent = "Publishing…";
    const md = `---\ntitle: ${oneLine(editing.title)}\ndate: ${editing.date}\ntags: ${oneLine(editing.tags)}\nsummary: ${oneLine(editing.summary)}\n---\n\n${editing.body.trim()}\n`;
    try {
      if (editing.isNew) {
        let slug = slugify(editing.title);
        if (posts.some((p) => p.slug === slug)) slug += "-" + Date.now().toString(36).slice(-4);
        editing.sha = await writeFile(`posts/${slug}.md`, md, `New post: ${oneLine(editing.title)}`);
        const idx = [slug, ...posts.map((p) => p.slug)];
        postIndexSha = await writeFile("posts/index.json", JSON.stringify(idx, null, 2) + "\n", `Add ${slug} to blog index`, postIndexSha);
        editing.slug = slug; editing.isNew = false;
      } else {
        editing.sha = await writeFile(`posts/${editing.slug}.md`, md, `Update post: ${oneLine(editing.title)}`, editing.sha);
      }
      editing.dirty = false;
      posts = null; window.App && window.App.clearPosts();
      editing = null;
      await loadPosts();
      window.Fx && window.Fx.toast("✔ Post published. Live in about a minute.");
    } catch (e) {
      st.innerHTML = `<span class="adm-err">Publish failed: ${esc(e.message)}</span>`;
    }
  }

  async function delPost() {
    if (!confirm(`Delete "${editing.title}" for good?`)) return;
    try {
      await deleteFile(`posts/${editing.slug}.md`, `Delete post: ${editing.slug}`, editing.sha);
      const idx = posts.map((p) => p.slug).filter((s) => s !== editing.slug);
      postIndexSha = await writeFile("posts/index.json", JSON.stringify(idx, null, 2) + "\n", `Remove ${editing.slug} from blog index`, postIndexSha);
      editing = null; posts = null; window.App && window.App.clearPosts();
      await loadPosts();
      window.Fx && window.Fx.toast("Post deleted");
    } catch (e) {
      root.querySelector("#post-status").innerHTML = `<span class="adm-err">Delete failed: ${esc(e.message)}</span>`;
    }
  }

  addEventListener("beforeunload", (e) => { if (dirty || (editing && editing.dirty)) { e.preventDefault(); e.returnValue = ""; } });

  return { render, mount };
})();
