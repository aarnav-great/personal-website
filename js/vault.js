/* Home hero: a cartoony credit card that bursts into stuff.
   The card bobs and wiggles. Shortly after the page opens (or when you tap it, or start scrolling)
   it shakes and POPS: coins, notes and the four "What I'm into" icons fly out with bouncy physics.
   Coins and notes are then collected by the ₹ logo in the nav; the icons fly down and land in
   their cards. The card pops back, and you can tap it to do it again. */
window.Vault = (() => {
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => window.MD.esc(String(s ?? ""));

  function markup(P, hero) {
    return `
    <section class="hero vault" id="vault">
      ${hero}
      <div class="hero-pic">
        <button class="pcard" type="button" aria-label="Tap the card">
          <span class="pc-brand">PaisaPath</span><span class="pc-tier">Foundation</span>
          <i class="pc-chip"></i><i class="pc-wave"></i>
          <span class="pc-num">2026 •••• •••• 0010</span>
          <span class="pc-name">${esc((P.name || "").toUpperCase())}</span>
          <span class="pc-exp"><small>VALID<br>THRU</small> ∞</span>
          <span class="pc-tap">tap me!</span>
        </button>
      </div>
    </section>`;
  }

  const rand = (a, b) => a + Math.random() * (b - a);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function mount(root) {
    if (!root) return;
    const card = root.querySelector(".pcard");
    const tap = root.querySelector(".pc-tap");
    const slots = [...document.querySelectorAll(".focus .ico")];
    const navCoin = document.querySelector(".brand-coin");
    let busy = false, done = false, layer = null, raf = 0;

    // Pointer tilt for the idle card.
    const onMove = (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / innerWidth, y = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      card.style.setProperty("--tx", (x * 22).toFixed(2) + "deg");
      card.style.setProperty("--ty", (y * -18).toFixed(2) + "deg");
    };
    addEventListener("pointermove", onMove, { passive: true });

    if (reduce()) { card.addEventListener("click", () => card.classList.toggle("flip")); return; }
    slots.forEach((s) => s.classList.add("await"));

    const cleanup = () => {
      removeEventListener("pointermove", onMove);
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      if (layer) layer.remove();
      clearTimeout(auto);
    };
    const alive = () => { if (root.isConnected) return true; cleanup(); return false; };

    const onScroll = () => { if (!done && scrollY > 30) burst(); };
    addEventListener("scroll", onScroll, { passive: true });
    card.addEventListener("click", () => burst());
    const auto = setTimeout(() => { if (!done) burst(); }, 2200);

    function makeItem(kind, i) {
      const el = document.createElement("div");
      el.className = "bi bi-" + kind;
      if (kind === "icon") { el.innerHTML = slots[i].innerHTML; el.style.background = slots[i].style.background; }
      if (kind === "coin") el.textContent = "₹";
      if (kind === "note") { el.innerHTML = "<b>₹</b>"; el.style.setProperty("--c", ["#9fe3b8", "#d8cbff", "#ffcdb5", "#bfe3ff"][i % 4]); }
      if (kind === "spark") { el.textContent = "✦"; el.style.color = ["#ffd75e", "#17945f", "#ff8a5c", "#7b61ff"][i % 4]; }
      layer.appendChild(el);
      return { el, kind, i, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, s: 1, phase: "fly" };
    }

    function burst() {
      if (busy || !alive()) return;
      busy = true; done = true;
      tap.textContent = "wheee!";
      card.classList.add("shake");
      setTimeout(() => { if (alive()) pop(); }, 520);
    }

    function pop() {
      card.classList.remove("shake");
      card.classList.add("gone");
      layer = document.createElement("div");
      layer.className = "burst-layer";
      document.body.appendChild(layer);
      const r = card.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const ring = document.createElement("div");
      ring.className = "bi-ring"; ring.style.left = cx + "px"; ring.style.top = cy + "px";
      layer.appendChild(ring);

      const items = [];
      slots.forEach((_, i) => items.push(makeItem("icon", i)));
      for (let i = 0; i < 9; i++) items.push(makeItem("coin", i));
      for (let i = 0; i < 5; i++) items.push(makeItem("note", i));
      for (let i = 0; i < 12; i++) items.push(makeItem("spark", i));
      const small = innerWidth < 600 ? 0.75 : 1;
      items.forEach((it) => {
        it.x = cx + rand(-r.width / 3, r.width / 3); it.y = cy + rand(-r.height / 4, r.height / 4);
        it.vx = rand(-750, 750) * small; it.vy = rand(-1250, -550) * small;
        it.vr = rand(-720, 720); it.r = rand(-30, 30);
        it.w = it.el.offsetWidth; it.h = it.el.offsetHeight;
        it.life = rand(0.6, 1.1);
      });

      const t0 = performance.now();
      let last = t0, collected = 0;
      const homeAt = 1.0; // seconds of bouncing before things fly to where they belong
      const sink = items.filter((it) => it.kind === "coin" || it.kind === "note");
      const icons = items.filter((it) => it.kind === "icon");

      function step(now) {
        if (!alive()) return;
        const dt = Math.min(0.033, (now - last) / 1000); last = now;
        const t = (now - t0) / 1000;
        const floor = innerHeight - 8, right = innerWidth;
        let active = 0;
        for (const it of items) {
          if (it.phase === "done") continue;
          active++;
          if (it.phase === "fly") {
            it.vy += 2600 * dt;
            it.x += it.vx * dt; it.y += it.vy * dt; it.r += it.vr * dt;
            if (it.y + it.h / 2 > floor) { it.y = floor - it.h / 2; it.vy *= -0.55; it.vx *= 0.8; it.vr *= 0.7; }
            if (it.x - it.w / 2 < 0) { it.x = it.w / 2; it.vx *= -0.7; }
            if (it.x + it.w / 2 > right) { it.x = right - it.w / 2; it.vx *= -0.7; }
            if (it.kind === "spark") {
              it.s = Math.max(0, 1 - t / it.life);
              if (it.s <= 0) { it.phase = "done"; it.el.remove(); continue; }
            } else {
              const order = it.kind === "icon" ? it.i * 0.14 : 0.25 + sink.indexOf(it) * 0.04;
              if (t > homeAt + order) { it.phase = "home"; it.hs = now; it.fx = it.x; it.fy = it.y; it.fr = it.r; }
            }
          } else if (it.phase === "home") {
            const dur = it.kind === "icon" ? 0.75 : 0.55;
            const k = Math.min(1, (now - it.hs) / 1000 / dur);
            const target = (it.kind === "icon" ? slots[it.i] : navCoin).getBoundingClientRect();
            const tx = target.left + target.width / 2, ty = target.top + target.height / 2;
            const e = it.kind === "icon" ? easeInOut(k) : easeOut(k) * easeOut(k);
            const lift = Math.sin(k * Math.PI) * (it.kind === "icon" ? -140 : -60);
            it.x = it.fx + (tx - it.fx) * e;
            it.y = it.fy + (ty - it.fy) * e + lift;
            it.r = it.fr * (1 - e);
            if (it.kind !== "icon") it.s = 1 - 0.7 * e;
            else it.s = 1 + (target.width / it.w - 1) * e;
            if (k >= 1) {
              it.phase = "done"; it.el.remove();
              if (it.kind === "icon") land(slots[it.i]);
              else collect(++collected, tx, ty);
            }
          }
          it.el.style.transform = `translate(${(it.x - it.w / 2).toFixed(1)}px,${(it.y - it.h / 2).toFixed(1)}px) rotate(${it.r.toFixed(1)}deg) scale(${it.s.toFixed(3)})`;
        }
        if (active) raf = requestAnimationFrame(step);
        else finish();
      }
      raf = requestAnimationFrame(step);
    }

    function land(slot) {
      slot.classList.remove("await", "landed");
      void slot.offsetWidth;
      slot.classList.add("landed");
    }

    function collect(n, x, y) {
      if (!navCoin) return;
      navCoin.classList.remove("bump"); void navCoin.offsetWidth; navCoin.classList.add("bump");
      if (n % 2 === 1 && layer) {
        const plus = document.createElement("div");
        plus.className = "bi-plus";
        plus.textContent = "+₹" + [10, 20, 50, 100, 200, 500, 2000][Math.floor(n / 2) % 7];
        plus.style.left = x + 14 + "px"; plus.style.top = y + "px";
        layer.appendChild(plus);
        setTimeout(() => plus.remove(), 900);
      }
    }

    function finish() {
      setTimeout(() => {
        if (!alive()) return;
        if (layer) { layer.remove(); layer = null; }
        slots.forEach((s) => s.classList.remove("await"));
        tap.textContent = "again!";
        card.classList.remove("gone");
        card.classList.add("back");
        setTimeout(() => card.classList.remove("back"), 700);
        busy = false;
      }, 350);
    }
  }

  return { markup, mount };
})();
