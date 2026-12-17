/* Home "design board": a cartoon cursor draws and drags vector pieces into place,
   like a design tool. Afterwards visitors can drag the pieces around themselves. */
window.Board = (function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const EASE = "cubic-bezier(.5, 0, .25, 1)";

  function markup(P) {
    const role = (P.experience && P.experience[0]) || { title: "Founder", org: "PaisaPath Foundation" };
    const edu = (P.education && P.education[0]) || { title: "Student", org: "" };
    return `
      <div class="board" id="board" role="img" aria-label="Animated illustration: a cursor arranges cards about ${P.name}">
        <div class="board-tab"><i></i><i></i><i></i><span>${(P.handle || "me")}.design</span></div>
        <div class="el el-founder" data-label="Card"><small>${role.title}</small><b>${role.org}</b></div>
        <div class="el el-chart" data-label="Chart"><small>Savings ↑</small>
          <div class="bars"><i style="--h:28%"></i><i style="--h:42%"></i><i style="--h:38%"></i><i style="--h:62%"></i><i style="--h:88%"></i></div></div>
        <a class="el el-btn" href="#/projects" data-label="Button">See my work →</a>
        <div class="el el-coin" data-label="Sticker">₹</div>
        <div class="el el-note" data-label="Note"><b>${edu.title}${edu.org ? " · " + edu.org.split("·")[0].trim() : ""}</b>${P.location || ""}</div>
        <svg class="el el-pen" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d="M3 25 C 18 25, 22 12, 34 16 S 52 26, 62 14 S 82 4, 97 5"/></svg>
        <div class="marquee"></div>
        <div class="sel"><b></b><b></b><b></b><b></b><em></em></div>
        <div class="bot"><svg width="26" height="28" viewBox="0 0 26 28"><path d="M3 2 L3 22 L8.6 16.8 L12.4 25 L16.2 23.3 L12.5 15.4 L20 15.4 Z" fill="#2f7bff" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg><span>${(P.name || "").split(" ")[0]}</span></div>
        <div class="board-hint">psst, you can drag these around</div>
      </div>`;
  }

  function mount(board) {
    if (!board) return;
    const $ = (s) => board.querySelector(s);
    const bot = $(".bot"), sel = $(".sel"), marquee = $(".marquee");
    const els = {
      founder: $(".el-founder"), chart: $(".el-chart"), btn: $(".el-btn"),
      coin: $(".el-coin"), note: $(".el-note"), pen: $(".el-pen")
    };
    enableDrag(board);
    if (reduce) { board.classList.add("static"); bot.remove(); els.pen.classList.add("draw"); return; }

    let cx = 0, cy = 0, userBusy = false;
    const alive = () => document.body.contains(board);
    const abortIfGone = () => { if (!alive()) throw new Error("gone"); };
    board.addEventListener("pointerdown", () => (userBusy = true));
    addEventListener("pointerup", () => setTimeout(() => (userBusy = false), 1500));

    const rectOf = (el) => {
      const r = el.getBoundingClientRect(), b = board.getBoundingClientRect();
      return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height };
    };
    const place = (x, y) => { cx = x; cy = y; bot.style.transform = `translate(${x}px, ${y}px)`; };
    async function cursorTo(x, y, dur = 500) {
      abortIfGone();
      const a = bot.animate([{ transform: `translate(${cx}px, ${cy}px)` }, { transform: `translate(${x}px, ${y}px)` }], { duration: dur, easing: EASE, fill: "forwards" });
      cx = x; cy = y;
      await a.finished; a.commitStyles(); a.cancel();
    }
    const press = async (down) => { bot.classList.toggle("press", down); await sleep(90); };
    function showSel(el, on = true) {
      if (!on) return sel.classList.remove("on");
      const r = rectOf(el), pad = 4;
      Object.assign(sel.style, { left: r.x - pad + "px", top: r.y - pad + "px", width: r.w + pad * 2 + "px", height: r.h + pad * 2 + "px" });
      sel.querySelector("em").textContent = el.dataset.label;
      sel.classList.add("on");
    }
    const rotOf = (el) => getComputedStyle(el).getPropertyValue("--rot").trim() || "0deg";

    // Draw a frame with the marquee tool, then the piece appears inside it.
    async function draw(el) {
      const r = rectOf(el);
      await cursorTo(r.x, r.y);
      await press(true);
      Object.assign(marquee.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px", opacity: 1 });
      const m = marquee.animate([{ clipPath: "inset(0 100% 100% 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 550, easing: EASE, fill: "forwards" });
      await cursorTo(r.x + r.w, r.y + r.h, 550);
      await m.finished;
      await press(false);
      el.classList.add("shown");
      el.animate([{ transform: `scale(.85) rotate(${rotOf(el)})`, opacity: 0 }, { transform: `scale(1) rotate(${rotOf(el)})`, opacity: 1 }], { duration: 380, easing: "cubic-bezier(.3,1.6,.5,1)" });
      marquee.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
      showSel(el); await sleep(300); showSel(el, false);
    }

    // Grab a piece from elsewhere on the board and drop it into place.
    async function drag(el, dx, dy) {
      const r = rectOf(el), gx = r.x + r.w * 0.5, gy = r.y + r.h * 0.5, rot = rotOf(el);
      const from = `translate(${dx}px, ${dy}px) rotate(calc(${rot} + 8deg))`, to = `translate(0px, 0px) rotate(${rot})`;
      el.style.transform = from;
      el.classList.add("shown");
      el.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: from }], { duration: 250 });
      await cursorTo(gx + dx, gy + dy);
      await press(true);
      el.classList.add("dragging");
      const a = el.animate([{ transform: from }, { transform: to }], { duration: 650, easing: EASE, fill: "forwards" });
      await cursorTo(gx, gy, 650);
      await a.finished;
      el.style.transform = ""; a.cancel();
      el.classList.remove("dragging");
      await press(false);
      el.animate([{ transform: `scale(1.06) rotate(${rot})` }, { transform: `scale(1) rotate(${rot})` }], { duration: 300, easing: "cubic-bezier(.3,1.6,.5,1)" });
      showSel(el); await sleep(280); showSel(el, false);
    }

    // Trace the pen stroke along its path.
    async function pen(el) {
      const path = el.querySelector("path"), r = rectOf(el), len = path.getTotalLength();
      const pts = Array.from({ length: 16 }, (_, i) => {
        const p = path.getPointAtLength((len * i) / 15);
        return { x: r.x + (p.x / 100) * r.w, y: r.y + (p.y / 30) * r.h };
      });
      await cursorTo(pts[0].x, pts[0].y);
      await press(true);
      el.classList.add("draw");
      const a = bot.animate(pts.map((p) => ({ transform: `translate(${p.x}px, ${p.y}px)` })), { duration: 900, easing: "ease", fill: "forwards" });
      cx = pts[15].x; cy = pts[15].y;
      await a.finished; a.commitStyles(); a.cancel();
      await press(false);
    }

    async function click(el) {
      const r = rectOf(el);
      await cursorTo(r.x + r.w * 0.7, r.y + r.h * 0.6, 450);
      await press(true);
      el.animate([{ transform: "translate(2px,2px)", boxShadow: "1px 1px 0 var(--shadow)" }, { transform: "none" }], { duration: 260 });
      await press(false);
    }

    async function run() {
      const b = board.getBoundingClientRect();
      place(b.width * 0.55, b.height + 30);
      try {
        await draw(els.founder);
        await drag(els.chart, -b.width * 0.12, b.height * 0.42);
        await drag(els.btn, b.width * 0.22, b.height * 0.2);
        await drag(els.coin, b.width * 0.06, -b.height * 0.32);
        els.coin.classList.add("spin");
        await draw(els.note);
        await pen(els.pen);
        board.classList.add("live");
        idle();
      } catch (e) { /* page changed mid-animation */ }
    }

    // Afterwards the cursor drifts between pieces, like someone tidying a design.
    async function idle() {
      const pieces = [els.founder, els.chart, els.btn, els.coin, els.note];
      let i = 0;
      try {
        while (alive()) {
          await sleep(2600);
          if (userBusy || document.hidden) continue;
          const el = pieces[i++ % pieces.length], r = rectOf(el);
          await cursorTo(r.x + r.w * 0.55, r.y + r.h * 0.55, 900);
          showSel(el); await sleep(900); showSel(el, false);
        }
      } catch (e) { /* stopped */ }
    }

    // Start when the board scrolls into view.
    const io = new IntersectionObserver((en) => {
      if (en[0].isIntersecting) { io.disconnect(); run(); }
    }, { threshold: 0.35 });
    io.observe(board);
  }

  // Visitors can move the pieces too.
  function enableDrag(board) {
    let drag = null;
    board.addEventListener("pointerdown", (e) => {
      const el = e.target.closest(".el");
      if (!el || el.classList.contains("el-pen")) return;
      const cs = getComputedStyle(el);
      drag = { el, x: e.clientX, y: e.clientY, ux: parseFloat(cs.getPropertyValue("--ux")) || 0, uy: parseFloat(cs.getPropertyValue("--uy")) || 0, moved: false };
      el.setPointerCapture(e.pointerId);
    });
    board.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; drag.el.classList.add("dragging"); }
      drag.el.style.setProperty("--ux", drag.ux + dx + "px");
      drag.el.style.setProperty("--uy", drag.uy + dy + "px");
    });
    const end = () => { if (drag) { drag.el.classList.remove("dragging"); board.dataset.moved = drag.moved ? "1" : ""; drag = null; } };
    board.addEventListener("pointerup", end);
    board.addEventListener("pointercancel", end);
    // A drag on the CV button should not count as a click.
    board.addEventListener("click", (e) => { if (board.dataset.moved) { e.preventDefault(); board.dataset.moved = ""; } }, true);
  }

  return { markup, mount };
})();
