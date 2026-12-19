/* Photos and certificates on achievements, projects and blog posts.
   Gallery.html(list, caption) turns a list of file paths into thumbnails (images) and
   certificate cards (PDFs). Tapping an image opens a full-screen viewer with next/previous,
   swipe, arrow keys and Esc. Images inside blog posts open in the same viewer. */
window.Gallery = (() => {
  const esc = (s) => window.MD.esc(String(s ?? ""));
  const isPdf = (p) => /\.pdf(\?|#|$)/i.test(p);
  const name = (p) => { let n = p.split("/").pop().replace(/\.[a-z0-9]+$/i, ""); try { n = decodeURIComponent(n); } catch {} return n.replace(/-[a-z0-9]{6,9}$/, "").replace(/[-_]+/g, " "); };

  function html(list, caption = "", cls = "") {
    const items = (Array.isArray(list) ? list : list ? [list] : []).filter(Boolean);
    if (!items.length) return "";
    items.sort((a, b) => isPdf(a) - isPdf(b)); // photos first, then certificates
    return `<div class="gallery ${cls}" data-caption="${esc(caption)}">${items.map((p) => isPdf(p)
      ? `<a class="g-pdf" href="${esc(p)}" target="_blank" rel="noopener"><span class="g-pdf-ico">PDF</span><span><b>Certificate</b><small>${esc(name(p))}</small></span></a>`
      : `<button type="button" class="g-img" data-full="${esc(p)}" aria-label="Open photo"><img src="${esc(p)}" alt="${esc(caption || name(p))}" loading="lazy"></button>`).join("")}</div>`;
  }

  /* ---- viewer ---- */
  let box = null, list = [], at = 0, caption = "";
  function open(srcs, i, cap) {
    list = srcs; at = i; caption = cap || "";
    if (!box) {
      box = document.createElement("div");
      box.className = "lightbox";
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "true");
      box.innerHTML = `<button class="lb-x" aria-label="Close">✕</button><button class="lb-prev" aria-label="Previous">‹</button>
        <figure><img alt=""><figcaption></figcaption></figure><button class="lb-next" aria-label="Next">›</button>`;
      box.addEventListener("click", (e) => {
        if (e.target.closest(".lb-prev")) return go(-1);
        if (e.target.closest(".lb-next")) return go(1);
        if (e.target.closest(".lb-x") || !e.target.closest("img")) close();
      });
      let x0 = null;
      box.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
      box.addEventListener("touchend", (e) => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0; x0 = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      });
    }
    document.body.appendChild(box);
    document.body.classList.add("lb-open");
    show();
    box.querySelector(".lb-x").focus();
  }
  function show() {
    box.querySelector("img").src = list[at];
    box.querySelector("img").alt = caption;
    box.querySelector("figcaption").textContent = (caption ? caption + " · " : "") + (list.length > 1 ? `${at + 1} / ${list.length}` : "");
    box.classList.toggle("single", list.length < 2);
  }
  function go(d) { at = (at + d + list.length) % list.length; show(); }
  function close() { if (box) box.remove(); document.body.classList.remove("lb-open"); }

  document.addEventListener("keydown", (e) => {
    if (!box || !box.isConnected) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  });
  document.addEventListener("click", (e) => {
    const t = e.target.closest(".g-img");
    if (t) {
      const g = t.closest(".gallery"), btns = [...g.querySelectorAll(".g-img")];
      return open(btns.map((b) => b.dataset.full), btns.indexOf(t), g.dataset.caption);
    }
    const img = e.target.closest(".post img:not(.post-cover)");
    if (img && !img.closest(".adm-preview")) {
      const all = [...img.closest(".post").querySelectorAll("img:not(.post-cover)")];
      open(all.map((i) => i.src), all.indexOf(img), img.alt);
    }
  });
  addEventListener("hashchange", close);

  return { html, isPdf, open };
})();
