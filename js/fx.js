/* Visual effects and easter eggs. Everything here is optional sugar. */
window.Fx = (function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = matchMedia("(pointer: coarse)").matches;
  const PAGES = ["home", "about", "projects", "achievements", "blog"];

  /* ---------- toast ---------- */
  function toast(html, cls = "") {
    const t = document.createElement("div");
    t.className = "toast " + cls;
    t.innerHTML = html;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add("out"), 3200);
    setTimeout(() => t.remove(), 3700);
  }

  /* ---------- custom cursor ---------- */
  function cursor() {
    if (touch || reduce) return;
    const dot = document.createElement("div"), ring = document.createElement("div");
    dot.className = "c-dot"; ring.className = "c-ring";
    document.body.append(dot, ring);
    document.documentElement.classList.add("has-cursor");
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    addEventListener("mousemove", (e) => {
      x = e.clientX; y = e.clientY;
      dot.style.transform = `translate(${x}px, ${y}px)`;
      const hot = e.target.closest("a, button, input, .tilt, .term");
      ring.classList.toggle("hot", !!hot);
    });
    addEventListener("mousedown", () => ring.classList.add("down"));
    addEventListener("mouseup", () => ring.classList.remove("down"));
    (function loop() {
      rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- background: faint falling digits and ₹ ---------- */
  function matrix() {
    if (reduce) return;
    const c = document.createElement("canvas");
    c.id = "matrix";
    document.body.prepend(c);
    const g = c.getContext("2d");
    const chars = "0123456789₹%+−.▲▼";
    const size = 16;
    let cols = [], W, H;
    function resize() {
      W = c.width = innerWidth; H = c.height = innerHeight;
      cols = Array.from({ length: Math.ceil(W / size) }, () => Math.random() * -H / size);
    }
    resize(); addEventListener("resize", resize);
    let last = 0;
    (function draw(t) {
      requestAnimationFrame(draw);
      if (t - last < 60 || document.hidden) return;
      last = t;
      g.fillStyle = "rgba(7, 11, 10, 0.18)";
      g.fillRect(0, 0, W, H);
      g.font = `${size - 3}px JetBrains Mono, monospace`;
      cols.forEach((yy, i) => {
        const ch = chars[(Math.random() * chars.length) | 0];
        g.fillStyle = Math.random() < 0.08 ? "#f5b942" : "#35e08a";
        g.fillText(ch, i * size, yy * size);
        cols[i] = yy * size > H && Math.random() > 0.975 ? 0 : yy + 1;
      });
    })(0);
  }

  /* ---------- coin burst on click ---------- */
  function coins() {
    if (reduce) return;
    addEventListener("pointerdown", (e) => {
      if (e.target.closest("input, textarea, .cv-sheet, .adm")) return;
      for (let i = 0; i < 6; i++) {
        const s = document.createElement("span");
        s.className = "coin-pop";
        s.textContent = "₹";
        const a = (Math.PI * 2 * i) / 6 + Math.random() * 0.6;
        s.style.left = e.clientX + "px"; s.style.top = e.clientY + "px";
        s.style.setProperty("--dx", Math.cos(a) * (30 + Math.random() * 40) + "px");
        s.style.setProperty("--dy", Math.sin(a) * (30 + Math.random() * 40) - 30 + "px");
        document.body.appendChild(s);
        setTimeout(() => s.remove(), 900);
      }
    });
  }

  /* ---------- scroll progress bar ---------- */
  function progress() {
    const bar = document.createElement("div");
    bar.id = "progress";
    document.body.appendChild(bar);
    addEventListener("scroll", () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    }, { passive: true });
  }

  /* ---------- konami code ---------- */
  function konami() {
    const code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    let i = 0;
    addEventListener("keydown", (e) => {
      i = e.key === code[i] ? i + 1 : (e.key === code[0] ? 1 : 0);
      if (i === code.length) {
        i = 0;
        window.Rain.play(null, { count: 260, curtain: false });
        toast("🎮 <b>Cheat code accepted</b> — infinite liquidity unlocked", "gold");
      }
    });
  }

  /* ---------- exploration meter ---------- */
  function explorer() {
    const hud = document.createElement("a");
    hud.id = "explore";
    hud.title = "Visit every page to unlock a surprise";
    document.body.appendChild(hud);
    return function visit(page) {
      const seen = new Set(JSON.parse(localStorage.getItem("explored") || "[]"));
      const was = seen.size;
      seen.add(page);
      localStorage.setItem("explored", JSON.stringify([...seen]));
      const n = PAGES.filter((p) => seen.has(p)).length;
      hud.innerHTML = `<span>explored</span> ${PAGES.map((p) => `<i class="${seen.has(p) ? "on" : ""}"></i>`).join("")} <b>${n}/${PAGES.length}</b>`;
      hud.classList.toggle("done", n === PAGES.length);
      if (n === PAGES.length && was < PAGES.length && seen.size > was) {
        setTimeout(() => {
          window.Rain.play(null, { count: 220, curtain: false });
          toast("🏆 <b>Achievement unlocked: Full Audit</b><br><small>You explored every page. Respect.</small>", "gold");
        }, 1900);
      }
    };
  }

  /* ---------- per-page effects ---------- */
  function scramble(el) {
    if (!el || reduce) return;
    const final = el.dataset.text || el.textContent;
    const glyphs = "₹$%#01<>/\\_=+*";
    let frame = 0;
    const id = setInterval(() => {
      el.textContent = [...final].map((ch, i) =>
        ch === " " ? " " : i < frame / 2 ? ch : glyphs[(Math.random() * glyphs.length) | 0]).join("");
      if (++frame > final.length * 2 + 4) { clearInterval(id); el.textContent = final; }
    }, 40);
  }

  function reveal(root) {
    const els = root.querySelectorAll(".card, .stat, .commit, .page-head, .hero-chart, .term");
    els.forEach((el, i) => { el.classList.add("reveal"); if (!el.style.getPropertyValue("--i")) el.style.setProperty("--i", i % 6); });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        io.unobserve(en.target);
        en.target.querySelectorAll("[data-count]").forEach(countUp);
        if (en.target.matches("[data-count]")) countUp(en.target);
      });
    }, { threshold: 0.15 });
    els.forEach((el) => io.observe(el));
  }

  function countUp(el) {
    const raw = el.dataset.count;
    const m = raw.match(/^([\d.,]+)(.*)$/);
    if (!m || reduce) { el.textContent = raw; return; }
    const target = parseFloat(m[1].replace(/,/g, "")), suffix = m[2];
    const t0 = performance.now(), dur = 1400;
    (function step(t) {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(target * e).toLocaleString("en-IN") + suffix;
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  function tilt(root) {
    if (touch || reduce) return;
    root.querySelectorAll(".tilt").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.transform = `perspective(800px) rotateX(${(0.5 - py) * 10}deg) rotateY(${(px - 0.5) * 12}deg) translateY(-4px)`;
        el.style.setProperty("--mx", px * 100 + "%");
        el.style.setProperty("--my", py * 100 + "%");
      });
      el.addEventListener("mouseleave", () => { el.style.transform = ""; });
    });
  }

  function magnet(root) {
    if (touch || reduce) return;
    root.querySelectorAll(".btn").forEach((b) => {
      b.addEventListener("mousemove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
      });
      b.addEventListener("mouseleave", () => { b.style.transform = ""; });
    });
  }

  /* ---------- live candlestick chart ---------- */
  function liveChart(box) {
    if (!box) return;
    const svg = box.querySelector("svg"), label = box.querySelector(".chart-price");
    const N = 30, W = 400, H = 220;
    let price = 100;
    const candles = [];
    const next = () => {
      const open = price;
      price = Math.max(30, price + (Math.random() - 0.4) * 9);
      return { open, close: price, hi: Math.max(open, price) + Math.random() * 5, lo: Math.min(open, price) - Math.random() * 5 };
    };
    for (let i = 0; i < N; i++) candles.push(next());
    function draw() {
      const lo = Math.min(...candles.map((c) => c.lo)), hi = Math.max(...candles.map((c) => c.hi));
      const y = (v) => H - 10 - ((v - lo) / (hi - lo || 1)) * (H - 20);
      const cw = W / N;
      svg.innerHTML = candles.map((c, i) => {
        const x = i * cw + cw * 0.2, up = c.close >= c.open;
        return `<g class="${up ? "up" : "dn"}"><line x1="${x + cw * 0.3}" x2="${x + cw * 0.3}" y1="${y(c.hi)}" y2="${y(c.lo)}"/>
          <rect x="${x}" width="${cw * 0.6}" y="${y(Math.max(c.open, c.close))}" height="${Math.max(2, Math.abs(y(c.open) - y(c.close)))}"/></g>`;
      }).join("") + `<line class="last" x1="0" x2="${W}" y1="${y(price)}" y2="${y(price)}"/>`;
      const first = candles[0].open, chg = ((price - first) / first) * 100;
      label.innerHTML = `₹${(price * 12.34).toFixed(2)} <span class="${chg >= 0 ? "up" : "dn"}">${chg >= 0 ? "▲" : "▼"} ${Math.abs(chg).toFixed(2)}%</span>`;
    }
    draw();
    const id = setInterval(() => {
      if (!document.body.contains(box)) return clearInterval(id);
      candles.shift(); candles.push(next()); draw();
    }, 1100);
  }

  /* ---------- wiring ---------- */
  let visit = () => {};
  function init() {
    cursor(); matrix(); coins(); progress(); konami();
    visit = explorer();
  }
  function page(name, root) {
    visit(name);
    reveal(root); tilt(root); magnet(root);
    scramble(root.querySelector("[data-scramble]"));
    liveChart(root.querySelector(".hero-chart"));
  }

  return { init, page, toast };
})();
