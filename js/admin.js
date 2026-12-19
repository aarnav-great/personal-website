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
  /* ---------------- photo / PDF uploads ----------------
     Files go to assets/uploads/<year>/ straight away. Photos are shrunk to 1800px and saved
     again as JPEG first, which also removes hidden details such as GPS location. */
  const MAX = 10 * 1024 * 1024;
  const blobUrls = {}; // uploaded this session: show the local copy until the site redeploys
  const viewUrl = (p) => blobUrls[p] || p;
  const isPdf = (p) => /\.pdf$/i.test(p || "");
  const bufToB64 = (buf) => {
    const bytes = new Uint8Array(buf);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  async function shrink(file) {
    if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type)) return file;
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
      const keepPng = file.type === "image/png" && file.size < 1.5e6;
      if (keepPng && k === 1) return file;
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      const ctx = c.getContext("2d");
      if (!keepPng) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); }
      ctx.drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r, keepPng ? "image/png" : "image/jpeg", 0.85));
      return new File([blob], file.name.replace(/\.[a-z0-9]+$/i, "") + (keepPng ? ".png" : ".jpg"), { type: blob.type });
    } catch { return file; }
  }
  async function upload(file) {
    const f = await shrink(file);
    const ext = ((f.name.match(/\.([a-z0-9]+)$/i) || [])[1] || "").toLowerCase();
    if (!/^(jpe?g|png|webp|gif|pdf)$/.test(ext)) throw new Error(`${file.name}: use a JPG, PNG or PDF.`);
    if (f.size > MAX) throw new Error(`${file.name} is over 10 MB.`);
    const base = slugify(f.name.replace(/\.[a-z0-9]+$/i, "")).slice(0, 40);
    const path = `assets/uploads/${new Date().getFullYear()}/${base}-${Date.now().toString(36)}.${ext}`;
    await gh(`/contents/${encodeURI(path)}`, {
      method: "PUT", body: JSON.stringify({ message: `Upload ${f.name}`, content: bufToB64(await f.arrayBuffer()), branch: REPO.branch })
    });
    blobUrls["/" + path] = URL.createObjectURL(f);
    return "/" + path;
  }
  async function uploadAll(input, onEach) {
    const files = [...input.files], label = input.nextElementSibling, was = label.textContent;
    input.disabled = true;
    for (let i = 0; i < files.length; i++) {
      label.textContent = `Uploading ${i + 1} of ${files.length}…`;
      try { onEach(await upload(files[i])); }
      catch (e) { window.Fx && window.Fx.toast("Upload failed: " + e.message); }
    }
    input.disabled = false; label.textContent = was;
  }
  const thumb = (m, act, path) => `<div class="adm-thumb">${isPdf(m) ? `<span class="g-pdf-ico">PDF</span>` : `<img src="${esc(viewUrl(m))}" alt="">`}
    <button type="button" data-act="${act}" ${path ? `data-path='${esc(JSON.stringify(path))}'` : ""} title="Remove">✕</button></div>`;

  async function deleteFile(path, message, sha) {
    await gh(`/contents/${encodeURI(path)}`, { method: "DELETE", body: JSON.stringify({ message, sha, branch: REPO.branch }) });
  }

  /* ---------------- what can be edited ---------------- */
  const F = (key, label, type = "text", extra = {}) => ({ key, label, type, ...extra });
  const TABS = {
    projects: { label: "Projects", fields: [
      F("projects", "Projects", "list", {
        title: (it) => it.name || "Untitled project",
        blank: () => ({ name: "New project", desc: "", tags: [], link: "", metric: "", media: [] }),
        fields: [F("name", "Name"), F("desc", "Description", "textarea"), F("tags", "Tags (comma separated)", "tags"),
          F("link", "Link (optional URL)"), F("metric", "Highlight (e.g. Founder, 500+ users)"), F("media", "Photos & certificates", "media")]
      })] },
    achievements: { label: "Achievements", fields: [
      F("achievements", "Achievements (newest first)", "list", {
        title: (it) => `${it.year || "—"} · ${it.title || "Untitled"}`,
        blank: () => ({ year: String(new Date().getFullYear()), title: "New achievement", detail: "", media: [] }),
        fields: [F("year", "Year"), F("title", "Title"), F("detail", "Details", "textarea"), F("media", "Photos & certificates", "media")]
      })] },
    blog: { label: "Blog" },
    profile: { label: "Profile", fields: [
      F("name", "Name"), F("handle", "Short handle (nav bar)"), F("role", "Role line"), F("tagline", "Tagline"), F("bio", "Short bio (2-3 sentences, used by Google and AI tools)", "textarea"), F("photo", "Photo (path in the repo, e.g. assets/me.jpg)"),
      F("email", "Contact email (shown on the site)"), F("noReplyEmail", "No-reply email (sender for future subscriber emails, not shown)"),
      F("links", "Links", "list", { title: (it) => it.label || "Link", blank: () => ({ label: "", url: "" }), fields: [F("label", "Label"), F("url", "URL")] }),
      F("stats", "Home stats", "list", { title: (it) => `${it.value} · ${it.label}`, blank: () => ({ value: "0", label: "" }), fields: [F("value", "Number"), F("label", "Label")] }),
      F("focus", "Focus areas (home)", "list", { title: (it) => it.title || "Area", blank: () => ({ title: "", text: "" }), fields: [F("title", "Title"), F("text", "Text")] }),
      F("story", "About me (blank line between paragraphs)", "paras"),
      F("facts", "Quick facts (about)", "list", { title: (it) => it.label || "Fact", blank: () => ({ label: "", value: "" }), fields: [F("label", "Label"), F("value", "Value")] }),
      F("experience", "Home board: role card (first item is shown)", "list", { title: (it) => `${it.title} · ${it.org}`, blank: () => ({ title: "", org: "" }), fields: [F("title", "Role"), F("org", "Organisation")] }),
      F("education", "Home board: note (first item is shown)", "list", { title: (it) => it.title, blank: () => ({ title: "", org: "" }), fields: [F("title", "Heading"), F("org", "Second line")] })
    ] },
    settings: { label: "🔑 Password" }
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
    if (def.type === "media") {
      const items = v || [];
      return `<div class="adm-f"><span>${def.label}</span>
        <div class="adm-media">${items.map((m, i) => thumb(m, "media-del", [...path, i])).join("")}
          <label class="adm-upload"><input type="file" accept="image/*,application/pdf" multiple data-upload='${p}'><span>＋ Add photo / PDF</span></label></div>
        <small class="muted">Photos (JPG, PNG) or PDF certificates. Big photos are shrunk automatically. Press Save &amp; publish after adding.</small></div>`;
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

  /* ---------------- password login (token encrypted with a password) ----------------
     admin-lock.json holds the GitHub token encrypted with AES-GCM; the key comes from the
     password via PBKDF2 (600,000 rounds). Without the password the file is useless. */
  const LOCK = "admin-lock.json";
  const te = new TextEncoder();
  const toB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function keyFrom(pw, salt, iter) {
    const base = await crypto.subtle.importKey("raw", te.encode(pw), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function lockToken(pw, tok) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), iter = 600000;
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyFrom(pw, salt, iter), te.encode(tok));
    return { v: 1, iter, salt: toB64(salt), iv: toB64(iv), data: toB64(data) };
  }
  async function unlockToken(pw, lock) {
    const key = await keyFrom(pw, fromB64(lock.salt), lock.iter);
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(lock.iv) }, key, fromB64(lock.data)));
  }
  let lockFile;
  async function getLock() {
    if (lockFile !== undefined) return lockFile;
    try { const r = await fetch(LOCK, { cache: "no-cache" }); lockFile = r.ok ? await r.json() : null; } catch { lockFile = null; }
    return lockFile;
  }

  /* ---------------- screens ---------------- */
  let intent = null;
  function render() { return `<section class="adm" id="adm"><p class="muted">Loading admin…</p></section>`; }

  function mount(sub) {
    root = document.getElementById("adm");
    root.addEventListener("input", onInput);
    root.addEventListener("click", onClick);
    root.addEventListener("change", onChange);
    intent = sub || null;
    if (state) applyIntent();
    draw();
  }

  // Quick-add links (#/admin/new-post, #/admin/new-achievement) open the right form.
  function applyIntent() {
    if (intent === "new-achievement") {
      tab = "achievements";
      const fresh = TABS.achievements.fields[0].blank();
      Object.defineProperty(fresh, "__open", { value: true, enumerable: false });
      (state.achievements = state.achievements || []).unshift(fresh);
      dirty = true;
    } else if (intent === "new-post") {
      tab = "blog";
      const start = () => { editing = { slug: null, title: "", date: new Date().toISOString().slice(0, 10), tags: "", summary: "", cover: "", body: "", isNew: true }; draw(); };
      posts ? start() : loadPosts().then(start);
    }
    intent = null;
  }

  function draw() {
    if (!root || !document.body.contains(root)) return;
    if (!token) return drawLogin();
    if (!state) { root.innerHTML = `<p class="muted">Fetching content from GitHub…</p>`; return load(); }
    const t = TABS[tab];
    const body = tab === "blog" ? blogHTML() : tab === "settings" ? settingsHTML() : t.fields.map((f) => fieldHTML(f, [f.key])).join("");
    root.innerHTML = `
      <div class="adm-bar">
        <h2>Admin</h2>
        <button class="btn ghost" data-act="logout">Log out</button>
      </div>
      <nav class="adm-tabs">${Object.entries(TABS).sort((a, b) => (a[0] === "settings") - (b[0] === "settings")).map(([k, v]) => `<button data-act="tab" data-tab="${k}" class="${k === tab ? "on" : ""}">${v.label}</button>`).join("")}</nav>
      <div class="adm-body">${body}</div>
      ${tab === "blog" || tab === "settings" ? "" : `<div class="adm-save"><span id="adm-status" class="muted">${dirty ? "● Unsaved changes" : "All changes saved"}</span>
        <button class="btn" data-act="save" ${dirty ? "" : "disabled"}>Save &amp; publish</button></div>`}`;
    if (tab === "blog" && editing) updatePreview();
  }

  async function drawLogin(msg = "", forceToken = false) {
    const lock = await getLock();
    const usePw = lock && !forceToken;
    root.innerHTML = `
      <div class="adm-login card">
        <h2>Admin</h2>
        ${usePw ? `
          <p>Welcome back. Enter your admin password.</p>
          <label class="adm-f"><span>Password</span><input type="password" id="adm-pw" autocomplete="current-password"></label>
          <label class="adm-check"><input type="checkbox" id="adm-remember"> Keep me signed in on this device</label>
          <button class="btn" data-act="pw-login">Unlock 🔓</button>
          <p class="adm-err">${esc(msg)}</p>
          <p class="muted small"><a href="#" data-act="use-token">Use a GitHub token instead</a></p>
        ` : `
          <p>Only the site owner can sign in. Paste your GitHub access token for <b>${REPO.owner}/${REPO.repo}</b>.
            After that you can set a simple password for your phone and other devices.</p>
          <label class="adm-f"><span>GitHub token</span><input type="password" id="adm-token" placeholder="github_pat_…" autocomplete="off"></label>
          <label class="adm-check"><input type="checkbox" id="adm-remember"> Keep me signed in on this device</label>
          <button class="btn" data-act="login">Unlock 🔓</button>
          <p class="adm-err">${esc(msg)}</p>
          ${lock ? `<p class="muted small"><a href="#" data-act="use-password">Use my password instead</a></p>` : ""}
          <details class="adm-help"><summary>How do I get a token? (one time, 2 minutes)</summary>
            <ol>
              <li>Open <a href="${TOKEN_URL}" target="_blank" rel="noopener">GitHub → Fine-grained token</a>.</li>
              <li>Name it "website admin" and pick an expiry (e.g. 1 year).</li>
              <li>Repository access: <b>Only select repositories</b> → <b>${REPO.repo}</b>.</li>
              <li>Permissions → Repository → <b>Contents: Read and write</b>.</li>
              <li>Generate, copy, paste it here. Keep it secret, like a password.</li>
            </ol>
          </details>`}
      </div>`;
    const inp = root.querySelector(usePw ? "#adm-pw" : "#adm-token");
    inp.addEventListener("keydown", (e) => e.key === "Enter" && (usePw ? pwLogin() : login()));
    inp.focus();
  }

  async function checkToken(t) {
    token = t;
    const repo = await gh("");
    if (repo.permissions && repo.permissions.push === false) throw Object.assign(new Error("This token can read but not write the repo."), { status: 403 });
  }
  function keep(t) { (root.querySelector("#adm-remember").checked ? localStorage : sessionStorage).setItem("gh_token", t); }

  async function login() {
    const t = root.querySelector("#adm-token").value.trim();
    if (!t) return;
    try { await checkToken(t); keep(t); draw(); }
    catch (e) {
      token = null;
      drawLogin(e.status === 401 ? "That token was rejected. Check you copied all of it." : e.status === 404 ? "This token can't see the repo. Give it access to " + REPO.repo + "." : e.message, true);
    }
  }

  async function pwLogin() {
    const pw = root.querySelector("#adm-pw").value, btn = root.querySelector('[data-act="pw-login"]');
    if (!pw) return;
    btn.disabled = true; btn.textContent = "Unlocking…";
    let t;
    try { t = await unlockToken(pw, lockFile); }
    catch { return drawLogin("Wrong password."); }
    try { await checkToken(t); keep(t); draw(); }
    catch (e) { token = null; drawLogin(e.status === 401 ? "Password is right, but the GitHub token inside has expired. Sign in with a new token, then set your password again." : e.message); }
  }

  function settingsHTML() {
    return `
      <div class="card adm-settings">
        <h3>Password login</h3>
        <p class="muted">Set a password so you can sign in on your phone or any device without the GitHub token.
          ${lockFile ? "<b>A password is already set.</b> Setting a new one replaces it." : ""}</p>
        <label class="adm-f"><span>New password (at least 10 characters)</span><input type="password" id="pw1" autocomplete="new-password"></label>
        <label class="adm-f"><span>Repeat password</span><input type="password" id="pw2" autocomplete="new-password"></label>
        <div class="adm-actions">
          <button class="btn" data-act="set-pw">Save password</button>
          ${lockFile ? `<button class="btn ghost" data-act="remove-pw">Remove password login</button>` : ""}
        </div>
        <p id="pw-status" class="muted"></p>
        <p class="muted small">Use a long, unique password. The site is public, so the password is the only thing protecting your token.
          If you change or regenerate the GitHub token, set the password again.</p>
      </div>`;
  }

  async function setPassword() {
    const a = root.querySelector("#pw1").value, b = root.querySelector("#pw2").value, st = root.querySelector("#pw-status");
    if (a.length < 10) { st.innerHTML = `<span class="adm-err">Use at least 10 characters.</span>`; return; }
    if (a !== b) { st.innerHTML = `<span class="adm-err">The two passwords don't match.</span>`; return; }
    st.textContent = "Encrypting and saving…";
    try {
      const lock = await lockToken(a, token);
      let sha; try { sha = (await readFile(LOCK)).sha; } catch { /* first time */ }
      await writeFile(LOCK, JSON.stringify(lock, null, 2) + "\n", "Set admin password login", sha);
      lockFile = lock;
      draw();
      window.Fx && window.Fx.toast("✔ Password saved. It works on other devices in about a minute.");
    } catch (e) { st.innerHTML = `<span class="adm-err">Couldn't save: ${esc(e.message)}</span>`; }
  }

  async function removePassword() {
    if (!confirm("Remove password login? You'll need the GitHub token to sign in.")) return;
    try { const f = await readFile(LOCK); await deleteFile(LOCK, "Remove admin password login", f.sha); lockFile = null; draw(); window.Fx && window.Fx.toast("Password login removed"); }
    catch (e) { root.querySelector("#pw-status").innerHTML = `<span class="adm-err">${esc(e.message)}</span>`; }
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
      getLock();
      if (intent) applyIntent();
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

  const keepOpen = (path) => { // keep the list item that holds `path` open after redrawing
    for (let n = path.length - 1; n > 0; n--) if (typeof path[n] === "number") {
      const it = getAt(state, path.slice(0, n + 1));
      if (it && typeof it === "object" && !Array.isArray(it)) Object.defineProperty(it, "__open", { value: true, enumerable: false, configurable: true });
    }
  };

  async function onChange(e) {
    const el = e.target;
    if (el.dataset.upload) {
      const path = JSON.parse(el.dataset.upload);
      await uploadAll(el, (url) => { const list = getAt(state, path) || []; list.push(url); setAt(state, path, list); markDirty(); });
      keepOpen(path); draw();
    } else if (el.dataset.postUpload) {
      const ta = root.querySelector('[data-post="body"]');
      let at = ta ? ta.selectionStart : editing.body.length;
      await uploadAll(el, (url) => {
        if (el.dataset.postUpload === "cover") editing.cover = url;
        else {
          const snippet = isPdf(url) ? `\n\n[📄 View certificate (PDF)](${url})\n\n` : `\n\n![${editing.title || "Photo"}](${url})\n\n`;
          editing.body = editing.body.slice(0, at) + snippet + editing.body.slice(at);
          at += snippet.length;
        }
        editing.dirty = true;
      });
      draw();
    }
  }

  async function onClick(e) {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (["up", "down", "del", "add"].includes(act)) e.preventDefault();
    const path = b.dataset.path ? JSON.parse(b.dataset.path) : null;
    if (act === "login") return login();
    if (act === "pw-login") return pwLogin();
    if (act === "use-token") { e.preventDefault(); return drawLogin("", true); }
    if (act === "use-password") { e.preventDefault(); return drawLogin(); }
    if (act === "set-pw") return setPassword();
    if (act === "remove-pw") return removePassword();
    if (act === "logout") return (!dirty || confirm("Discard unsaved changes?")) && logout();
    if (act === "tab") { tab = b.dataset.tab; editing = null; draw(); if (tab === "blog" && !posts) loadPosts(); return; }
    if (act === "save") return save();
    if (act === "media-del") {
      const path = JSON.parse(b.dataset.path), list = getAt(state, path.slice(0, -1));
      list.splice(path[path.length - 1], 1); markDirty(); keepOpen(path); return draw();
    }
    if (act === "cover-del") { editing.cover = ""; editing.dirty = true; return draw(); }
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
        return { slug, sha: f.sha, body, title: meta.title || slug, date: meta.date || "", tags: meta.tags || "", summary: meta.summary || "", cover: meta.cover || "" };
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
          <div class="adm-f"><span>Cover photo (optional)</span>
            <div class="adm-media">${editing.cover ? thumb(editing.cover, "cover-del") : ""}
              <label class="adm-upload"><input type="file" accept="image/*" data-post-upload="cover"><span>${editing.cover ? "Change cover" : "＋ Add cover photo"}</span></label></div></div>
          <label class="adm-f"><span>Post (Markdown: # heading, **bold**, *italic*, - list, [link](url))</span><textarea data-post="body" rows="18">${esc(editing.body)}</textarea></label>
          <label class="adm-upload adm-insert"><input type="file" accept="image/*,application/pdf" multiple data-post-upload="inline"><span>🖼 Insert photo / PDF where the cursor is</span></label>
          <div class="adm-save"><span id="post-status" class="muted"></span>
            ${editing.isNew ? "" : `<button class="btn ghost" data-act="del-post">Delete</button>`}
            <button class="btn" data-act="save-post">Publish post</button></div>
        </div>
        <article class="post adm-preview" id="adm-preview"></article>
      </div>`;
  }

  function updatePreview() {
    const el = root.querySelector("#adm-preview");
    if (!el) return;
    el.innerHTML = `${editing.cover ? `<img class="post-cover" src="${esc(viewUrl(editing.cover))}" alt="">` : ""}<div class="post-meta">${esc(editing.date)} · preview</div><h1>${esc(editing.title || "Untitled")}</h1>${window.MD.render(editing.body || "")}`;
    el.querySelectorAll("img").forEach((i) => { const src = i.getAttribute("src"); if (blobUrls[src]) i.src = blobUrls[src]; });
  }

  const slugify = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "post";
  const oneLine = (s) => String(s || "").replace(/\s*\n\s*/g, " ").trim();

  async function savePost() {
    const st = root.querySelector("#post-status");
    if (!editing.title.trim()) { st.textContent = "Give the post a title first."; return; }
    st.textContent = "Publishing…";
    const md = `---\ntitle: ${oneLine(editing.title)}\ndate: ${editing.date}\ntags: ${oneLine(editing.tags)}\nsummary: ${oneLine(editing.summary)}\n${editing.cover ? `cover: ${editing.cover}\n` : ""}---\n\n${editing.body.trim()}\n`;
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

  const isOwner = () => !!(sessionStorage.getItem("gh_token") || localStorage.getItem("gh_token"));
  return { render, mount, isOwner };
})();
