/* Page transition: Indian rupee notes and coins rain down the screen.
   Notes are drawn in the style of the RBI Mahatma Gandhi (New) Series, front and back,
   at their real size ratios. Real photos can be used instead: see assets/notes/README.md. */
window.Rain = (function () {
  // mm sizes are the real note sizes; motif = monument on the back
  const NOTES = [
    { v: "10",  dev: "१०",  mm: [123, 63], bg: "#c99064", bg2: "#e3b48a", ink: "#4a2513", motif: "konark", place: "Konark Sun Temple" },
    { v: "20",  dev: "२०",  mm: [129, 63], bg: "#cfd36c", bg2: "#e8eaa2", ink: "#4a4f12", motif: "ellora", place: "Ellora Caves" },
    { v: "50",  dev: "५०",  mm: [135, 66], bg: "#6fcad8", bg2: "#aee6ee", ink: "#0d4955", motif: "hampi", place: "Hampi with Chariot" },
    { v: "100", dev: "१००", mm: [142, 66], bg: "#b9a5dc", bg2: "#ddd1f0", ink: "#36255e", motif: "rani", place: "Rani ki Vav" },
    { v: "200", dev: "२००", mm: [146, 66], bg: "#f1c443", bg2: "#f9e08f", ink: "#664604", motif: "sanchi", place: "Sanchi Stupa" },
    { v: "500", dev: "५००", mm: [150, 66], bg: "#bdbca8", bg2: "#e0dfd0", ink: "#383a2e", motif: "redfort", place: "Red Fort" }
  ];
  const COINS = [
    { v: "10", mm: 27, ring: ["#f3d98a", "#c9a13e", "#8a6a1c"], core: ["#f4f5f6", "#c6cacd", "#7e8589"] },
    { v: "5",  mm: 25, ring: ["#f6e2a0", "#d2ad52", "#8d6c22"] },
    { v: "2",  mm: 23, ring: ["#f6f7f8", "#c3c8cc", "#7b8286"] },
    { v: "1",  mm: 20, ring: ["#f6f7f8", "#c3c8cc", "#7b8286"] }
  ];
  const PX = 1.2; // px per mm
  const sprites = [];
  let canvas, ctx, dpr, W, H, running = false;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const serial = () => Math.floor(rnd(0, 10)) + "AB" + " " + String(Math.floor(rnd(100000, 999999)));

  function sheet(w, h) {
    const c = document.createElement("canvas");
    c.width = w * 2; c.height = h * 2;
    const g = c.getContext("2d");
    g.scale(2, 2);
    return [c, g];
  }

  function paper(g, n, w, h, flip) {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, n.bg); grad.addColorStop(flip ? 0.35 : 0.55, n.bg2); grad.addColorStop(1, n.bg);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    // fine guilloche waves
    g.strokeStyle = n.ink + "22"; g.lineWidth = 0.4;
    for (let k = 0; k < 14; k++) {
      g.beginPath();
      for (let x = 0; x <= w; x += 3) {
        const y = h * (k / 14) + Math.sin(x / 9 + k) * 3 + Math.cos(x / 23 + k * 2) * 2;
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
    // micro-lettering band at the bottom edge
    g.fillStyle = n.ink + "55"; g.font = "3px Inter, sans-serif";
    g.fillText(("RBI " + n.v + " भारत ").repeat(30), 2, h - 2);
  }

  function gandhi(g, cx, cy, s, ink) {
    // light medallion
    const m = g.createRadialGradient(cx, cy, 2, cx, cy, s);
    m.addColorStop(0, "#ffffffaa"); m.addColorStop(1, "#ffffff00");
    g.fillStyle = m; g.beginPath(); g.ellipse(cx, cy, s * 0.9, s, 0, 0, Math.PI * 2); g.fill();
    g.save();
    g.fillStyle = ink + "cc"; g.strokeStyle = ink; g.lineWidth = 0.8;
    // shoulders / shawl
    g.beginPath(); g.moveTo(cx - s * 0.85, cy + s); g.quadraticCurveTo(cx - s * 0.7, cy + s * 0.42, cx - s * 0.18, cy + s * 0.38);
    g.lineTo(cx + s * 0.18, cy + s * 0.38); g.quadraticCurveTo(cx + s * 0.7, cy + s * 0.42, cx + s * 0.85, cy + s); g.closePath();
    g.globalAlpha = 0.55; g.fill(); g.globalAlpha = 1;
    // neck
    g.fillStyle = ink + "99"; g.fillRect(cx - s * 0.1, cy + s * 0.2, s * 0.2, s * 0.22);
    // head
    const hg = g.createRadialGradient(cx - s * 0.1, cy - s * 0.25, s * 0.05, cx, cy - s * 0.1, s * 0.45);
    hg.addColorStop(0, ink + "55"); hg.addColorStop(1, ink + "dd");
    g.fillStyle = hg; g.beginPath(); g.ellipse(cx, cy - s * 0.12, s * 0.3, s * 0.38, 0, 0, Math.PI * 2); g.fill();
    // ears
    g.fillStyle = ink + "cc";
    g.beginPath(); g.ellipse(cx - s * 0.31, cy - s * 0.08, s * 0.07, s * 0.11, -0.2, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(cx + s * 0.31, cy - s * 0.08, s * 0.07, s * 0.11, 0.2, 0, Math.PI * 2); g.fill();
    // round spectacles
    g.strokeStyle = "#ffffffcc"; g.lineWidth = 0.9;
    g.beginPath(); g.arc(cx - s * 0.12, cy - s * 0.12, s * 0.09, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx + s * 0.12, cy - s * 0.12, s * 0.09, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(cx - s * 0.03, cy - s * 0.13); g.lineTo(cx + s * 0.03, cy - s * 0.13); g.stroke();
    // smile + moustache
    g.beginPath(); g.arc(cx, cy + s * 0.04, s * 0.12, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
    g.fillStyle = "#ffffff88"; g.beginPath(); g.ellipse(cx, cy + s * 0.05, s * 0.09, s * 0.03, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function ashoka(g, x, y, s, ink) {
    g.fillStyle = ink + "cc";
    // three lions (bumps) on an abacus with base
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.ellipse(x + i * s * 0.28, y, s * 0.16, s * 0.22, 0, 0, Math.PI * 2); g.fill(); }
    g.fillRect(x - s * 0.5, y + s * 0.18, s, s * 0.14);
    g.beginPath(); g.moveTo(x - s * 0.4, y + s * 0.32); g.lineTo(x + s * 0.4, y + s * 0.32); g.lineTo(x + s * 0.25, y + s * 0.62); g.lineTo(x - s * 0.25, y + s * 0.62); g.fill();
    g.font = `${s * 0.22}px Inter, sans-serif`; g.textAlign = "center";
    g.fillText("सत्यमेव जयते", x, y + s * 0.86); g.textAlign = "left";
  }

  function thread(g, x, h, ink) {
    g.fillStyle = ink + "33"; g.fillRect(x, 0, 2.2, h);
    g.fillStyle = "#3fae8f";
    for (let y = 3; y < h; y += 9) g.fillRect(x - 0.2, y, 2.6, 4.5);
  }

  function front(n) {
    const w = n.mm[0] * PX, h = n.mm[1] * PX;
    const [c, g] = sheet(w, h);
    paper(g, n, w, h, false);
    const ink = n.ink;
    // left: see-through register + Devanagari numeral
    g.fillStyle = ink; g.font = `800 ${h * 0.22}px Inter, sans-serif`;
    g.fillText(n.dev, w * 0.04, h * 0.5);
    g.font = `600 ${h * 0.08}px JetBrains Mono, monospace`;
    g.fillText(serial(), w * 0.04, h * 0.14);
    // RBI name
    g.font = `700 ${h * 0.085}px Inter, sans-serif`;
    g.fillText("भारतीय रिज़र्व बैंक", w * 0.3, h * 0.15);
    g.font = `800 ${h * 0.058}px Inter, sans-serif`;
    g.fillText("RESERVE BANK OF INDIA", w * 0.3, h * 0.24);
    // portrait
    gandhi(g, w * 0.5, h * 0.6, h * 0.36, ink);
    // windowed security thread
    thread(g, w * 0.665, h, ink);
    // guarantee lines (rendered as illegible micro text) + signature
    g.fillStyle = ink + "88";
    for (let i = 0; i < 4; i++) g.fillRect(w * 0.7, h * (0.36 + i * 0.06), w * 0.12 - i * 4, 1);
    g.strokeStyle = ink; g.lineWidth = 0.8; g.beginPath();
    g.moveTo(w * 0.7, h * 0.66); g.bezierCurveTo(w * 0.73, h * 0.56, w * 0.75, h * 0.74, w * 0.78, h * 0.62); g.lineTo(w * 0.82, h * 0.66); g.stroke();
    // watermark window
    g.fillStyle = "#ffffff55"; g.beginPath(); g.ellipse(w * 0.85, h * 0.32, w * 0.05, h * 0.2, 0, 0, Math.PI * 2); g.fill();
    // Ashoka pillar emblem
    ashoka(g, w * 0.94, h * 0.5, h * 0.13, ink);
    // colour-shift denomination bottom-right
    const cs = g.createLinearGradient(w * 0.68, 0, w * 0.98, 0);
    cs.addColorStop(0, "#1c7a4e"); cs.addColorStop(1, "#1e4f9c");
    g.fillStyle = ["200", "500"].includes(n.v) ? cs : ink;
    g.font = `800 ${h * 0.16}px Inter, sans-serif`;
    g.textAlign = "right"; g.fillText("₹" + n.v, w * 0.97, h * 0.94); g.textAlign = "left";
    g.font = `600 ${h * 0.07}px JetBrains Mono, monospace`; g.fillStyle = ink;
    g.fillText(serial(), w * 0.2, h * 0.94);
    // border
    g.strokeStyle = ink + "55"; g.lineWidth = 1; g.strokeRect(1.5, 1.5, w - 3, h - 3);
    return { c, w, h };
  }

  /* simple monument silhouettes for the back */
  const MOTIFS = {
    konark(g, x, y, w, h) { // the Sun Temple wheel
      const r = h * 0.45, cx = x + w / 2, cy = y + h / 2;
      g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r * 0.8, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8); g.stroke(); }
      g.beginPath(); g.arc(cx, cy, r * 0.15, 0, Math.PI * 2); g.fill();
    },
    ellora(g, x, y, w, h) { // rock face with carved caves
      g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + h * 0.25); g.quadraticCurveTo(x + w / 2, y - h * 0.05, x + w, y + h * 0.25); g.lineTo(x + w, y + h); g.fill();
      g.fillStyle = "#ffffff66";
      for (let i = 0; i < 4; i++) { const cx = x + w * (0.14 + i * 0.24); g.beginPath(); g.moveTo(cx - w * 0.08, y + h); g.lineTo(cx - w * 0.08, y + h * 0.55); g.arc(cx, y + h * 0.55, w * 0.08, Math.PI, 0); g.lineTo(cx + w * 0.08, y + h); g.fill(); }
    },
    hampi(g, x, y, w, h) { // stone chariot
      g.fillRect(x + w * 0.15, y + h * 0.7, w * 0.7, h * 0.1);
      g.beginPath(); g.moveTo(x + w * 0.25, y + h * 0.7); g.lineTo(x + w * 0.3, y + h * 0.3); g.lineTo(x + w * 0.7, y + h * 0.3); g.lineTo(x + w * 0.75, y + h * 0.7); g.fill();
      g.beginPath(); g.arc(x + w / 2, y + h * 0.3, w * 0.16, Math.PI, 0); g.fill();
      g.fillRect(x + w * 0.49, y, w * 0.02, h * 0.15);
      g.lineWidth = 2;
      [0.32, 0.68].forEach((k) => { g.beginPath(); g.arc(x + w * k, y + h * 0.82, h * 0.16, 0, Math.PI * 2); g.stroke(); });
    },
    rani(g, x, y, w, h) { // stepwell: stepped terraces with pillars
      for (let i = 0; i < 5; i++) {
        const inset = i * w * 0.07, yy = y + h * (0.15 + i * 0.17);
        g.fillRect(x + inset, yy, w - inset * 2, h * 0.04);
        for (let p = x + inset + 4; p < x + w - inset - 2; p += 7) g.fillRect(p, yy + h * 0.04, 1.6, h * 0.12);
      }
    },
    sanchi(g, x, y, w, h) { // the Great Stupa with torana gate
      g.fillRect(x + w * 0.18, y + h * 0.82, w * 0.72, h * 0.1);
      g.beginPath(); g.ellipse(x + w * 0.54, y + h * 0.82, w * 0.3, h * 0.55, 0, Math.PI, 0); g.fill();
      g.fillRect(x + w * 0.49, y + h * 0.12, w * 0.1, h * 0.1);
      g.fillRect(x + w * 0.535, y, w * 0.01, h * 0.14);
      g.fillRect(x + w * 0.48, y + h * 0.02, w * 0.12, h * 0.03);
      // torana gate
      g.fillRect(x + w * 0.02, y + h * 0.35, w * 0.03, h * 0.57); g.fillRect(x + w * 0.17, y + h * 0.35, w * 0.03, h * 0.57);
      for (let i = 0; i < 3; i++) g.fillRect(x, y + h * (0.3 + i * 0.09), w * 0.22, h * 0.035);
    },
    redfort(g, x, y, w, h) { // fort wall, gate and chhatris
      g.fillRect(x, y + h * 0.5, w, h * 0.5);
      for (let i = 0; i < w; i += 6) g.fillRect(x + i, y + h * 0.44, 3, h * 0.06);
      g.fillRect(x + w * 0.38, y + h * 0.22, w * 0.24, h * 0.78);
      g.fillStyle = "#ffffff66"; g.beginPath(); g.arc(x + w / 2, y + h * 0.72, w * 0.06, Math.PI, 0); g.lineTo(x + w * 0.56, y + h); g.lineTo(x + w * 0.44, y + h); g.fill();
      g.fillStyle = g.strokeStyle;
      [0.42, 0.5, 0.58, 0.1, 0.9].forEach((k) => { g.beginPath(); g.arc(x + w * k, y + h * (k > 0.3 && k < 0.7 ? 0.22 : 0.44), w * 0.035, Math.PI, 0); g.fill(); });
    }
  };

  function back(n) {
    const w = n.mm[0] * PX, h = n.mm[1] * PX;
    const [c, g] = sheet(w, h);
    paper(g, n, w, h, true);
    const ink = n.ink;
    g.fillStyle = ink;
    // year of printing + Swachh Bharat spectacles
    g.font = `700 ${h * 0.08}px JetBrains Mono, monospace`;
    g.fillText(String(new Date().getFullYear()), w * 0.04, h * 0.16);
    g.strokeStyle = ink; g.lineWidth = 1.2;
    g.beginPath(); g.arc(w * 0.08, h * 0.32, h * 0.06, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(w * 0.17, h * 0.32, h * 0.06, 0, Math.PI * 2); g.stroke();
    g.font = `600 ${h * 0.055}px Inter, sans-serif`;
    g.fillText("स्वच्छ भारत", w * 0.05, h * 0.46);
    // language panel
    g.fillStyle = ink + "66";
    for (let i = 0; i < 8; i++) g.fillRect(w * 0.05, h * (0.54 + i * 0.045), w * 0.16, 1);
    // monument
    g.fillStyle = ink + "aa"; g.strokeStyle = ink + "aa";
    MOTIFS[n.motif](g, w * 0.27, h * 0.22, w * 0.46, h * 0.62);
    g.fillStyle = ink; g.font = `600 ${h * 0.055}px Inter, sans-serif`;
    g.fillText(n.place, w * 0.27, h * 0.94);
    // RBI + big Devanagari denomination
    g.textAlign = "right";
    g.font = `800 ${h * 0.06}px Inter, sans-serif`;
    g.fillText("RESERVE BANK OF INDIA", w * 0.97, h * 0.14);
    g.font = `800 ${h * (n.v.length > 2 ? 0.26 : 0.32)}px Inter, sans-serif`;
    g.fillText(n.dev, w * 0.97, h * 0.88);
    g.font = `800 ${h * 0.13}px Inter, sans-serif`;
    g.fillText("₹" + n.v, w * 0.97, h * 0.4);
    g.textAlign = "left";
    g.strokeStyle = ink + "55"; g.lineWidth = 1; g.strokeRect(1.5, 1.5, w - 3, h - 3);
    return { c, w, h };
  }

  function coinFace(cn, isBack) {
    const d = cn.mm * PX * 1.6, r = d / 2;
    const [c, g] = sheet(d, d);
    const metal = (stops, rad) => {
      const gr = g.createRadialGradient(r * 0.7, r * 0.6, 1, r, r, rad);
      gr.addColorStop(0, stops[0]); gr.addColorStop(0.55, stops[1]); gr.addColorStop(1, stops[2]);
      return gr;
    };
    g.fillStyle = metal(cn.ring, r); g.beginPath(); g.arc(r, r, r - 0.5, 0, Math.PI * 2); g.fill();
    g.strokeStyle = cn.ring[2]; g.lineWidth = 1; g.beginPath(); g.arc(r, r, r * 0.9, 0, Math.PI * 2); g.stroke();
    if (cn.core) { g.fillStyle = metal(cn.core, r * 0.66); g.beginPath(); g.arc(r, r, r * 0.64, 0, Math.PI * 2); g.fill(); }
    const ink = cn.ring[2];
    g.fillStyle = cn.core ? cn.core[2] : ink; g.textAlign = "center"; g.textBaseline = "middle";
    if (!isBack) {
      g.font = `800 ${r * 0.55}px Inter, sans-serif`; g.fillText("₹", r, r * 0.78);
      g.font = `800 ${r * 0.62}px Inter, sans-serif`; g.fillText(cn.v, r, r * 1.28);
    } else {
      ashoka(g, r, r * 0.62, r * 0.55, cn.core ? cn.core[2] : ink);
      g.fillStyle = cn.core ? cn.core[2] : ink; g.textAlign = "center";
      g.font = `700 ${r * 0.2}px Inter, sans-serif`; g.fillText("भारत  INDIA", r, r * 1.62);
    }
    return { c, w: d, h: d };
  }

  async function loadPhotos() {
    // Optional: real images listed in assets/notes/notes.json, e.g. {"500": {"front": "500-front.jpg", "back": "500-back.jpg"}}
    try {
      const map = await fetch("assets/notes/notes.json").then((r) => (r.ok ? r.json() : {}));
      const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = "assets/notes/" + src; });
      for (const sp of sprites) {
        const m = !sp.coin && map[sp.v];
        if (!m || !m.front) continue;
        try {
          sp.front = await load(m.front);
          sp.back = m.back ? await load(m.back) : sp.front;
        } catch { /* keep the drawn note */ }
      }
    } catch { /* no photos: drawn notes are used */ }
  }

  function init() {
    canvas = document.getElementById("rain");
    ctx = canvas.getContext("2d");
    NOTES.forEach((n) => {
      const f = front(n), b = back(n);
      sprites.push({ v: n.v, front: f.c, back: b.c, w: f.w, h: f.h });
    });
    COINS.forEach((cn) => {
      const f = coinFace(cn, false), b = coinFace(cn, true);
      sprites.push({ v: cn.v, coin: true, front: f.c, back: b.c, w: f.w, h: f.h });
    });
    loadPhotos();
    resize();
    addEventListener("resize", resize);
  }

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
  }

  /**
   * Play the rain. `onCover` runs when the screen is most covered,
   * which is when the page underneath is swapped.
   */
  function play(onCover, opts = {}) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || running) {
      onCover && onCover();
      return Promise.resolve();
    }
    running = true;
    const curtain = document.getElementById("curtain");
    const count = opts.count || Math.round(Math.min(55, 24 + W / 40));
    const useCurtain = opts.curtain !== false;
    const items = [];
    for (let i = 0; i < count; i++) {
      const sp = sprites[Math.floor(Math.random() * sprites.length)];
      const k = W < 600 ? 0.62 : W < 1000 ? 0.82 : 1; // smaller notes on phones and tablets
      const scale = k * (sp.coin ? 0.8 + Math.random() * 0.4 : 0.6 + Math.random() * 0.45);
      items.push({
        sp, scale,
        x: Math.random() * W,
        y: -80 - Math.random() * H * (opts.count ? 3 : 0.45),
        vy: 2 + Math.random() * 3,
        vx: (Math.random() - 0.5) * 1.2,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.12,
        flip: Math.random() * Math.PI * 2,
        vf: 0.08 + Math.random() * 0.12,
        sway: Math.random() * Math.PI * 2
      });
    }
    canvas.classList.add("on");
    if (useCurtain) curtain.classList.add("on");

    return new Promise((resolve) => {
      const start = performance.now();
      let covered = false;
      const DURATION = opts.count ? 3200 : 1700;
      function frame(now) {
        const t = now - start;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        for (const p of items) {
          p.vy += 0.22;
          p.y += p.vy;
          p.sway += 0.05;
          p.x += p.vx + Math.sin(p.sway) * (p.sp.coin ? 0.3 : 1.4);
          p.rot += p.vr;
          p.flip += p.vf;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          const sx = Math.cos(p.flip);
          ctx.scale(p.scale * Math.max(0.04, Math.abs(sx)), p.scale);
          ctx.drawImage(sx >= 0 ? p.sp.front : p.sp.back, -p.sp.w / 2, -p.sp.h / 2, p.sp.w, p.sp.h);
          if (!p.sp.coin && Math.abs(sx) < 0.6) { // shade the note as it turns edge-on
            ctx.fillStyle = `rgba(0,0,0,${(0.6 - Math.abs(sx)) * 0.5})`;
            ctx.fillRect(-p.sp.w / 2, -p.sp.h / 2, p.sp.w, p.sp.h);
          }
          ctx.restore();
        }
        if (!covered && t > 520) {
          covered = true;
          onCover && onCover();
          curtain.classList.remove("on");
        }
        if (t < DURATION) requestAnimationFrame(frame);
        else {
          ctx.clearRect(0, 0, W, H);
          canvas.classList.remove("on");
          running = false;
          resolve();
        }
      }
      requestAnimationFrame(frame);
    });
  }

  return { init, play, sprites };
})();
