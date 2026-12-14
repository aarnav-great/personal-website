/* Page transition: rupee notes and coins rain down the screen. */
window.Rain = (function () {
  const NOTES = [
    { v: "10", bg: "#9a6a48", ink: "#3b2214" },
    { v: "20", bg: "#cdd36a", ink: "#4a4d12" },
    { v: "50", bg: "#63c7d8", ink: "#0e4a55" },
    { v: "100", bg: "#bba6da", ink: "#3d2a5c" },
    { v: "200", bg: "#f2c64a", ink: "#5a4208" },
    { v: "500", bg: "#b8b8a6", ink: "#3a3a2e" }
  ];
  const sprites = [];
  let canvas, ctx, dpr, W, H, running = false;

  function makeNote(n) {
    const w = 150, h = 68, c = document.createElement("canvas");
    c.width = w * 2; c.height = h * 2;
    const g = c.getContext("2d");
    g.scale(2, 2);
    const r = 6;
    g.fillStyle = n.bg;
    g.beginPath(); g.roundRect(0, 0, w, h, r); g.fill();
    // subtle guilloche lines
    g.strokeStyle = n.ink + "33"; g.lineWidth = 0.7;
    for (let i = -h; i < w; i += 7) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); }
    // border
    g.strokeStyle = n.ink + "aa"; g.lineWidth = 1.4;
    g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 4); g.stroke();
    // watermark circle
    g.fillStyle = "#ffffff55";
    g.beginPath(); g.ellipse(w - 34, h / 2, 17, 21, 0, 0, Math.PI * 2); g.fill();
    // security thread
    g.fillStyle = n.ink + "99"; g.fillRect(w * 0.55, 4, 2.5, h - 8);
    // text
    g.fillStyle = n.ink;
    g.font = "800 22px Inter, sans-serif";
    g.fillText("₹" + n.v, 12, 34);
    g.font = "600 7px Inter, sans-serif";
    g.fillText("LEDGER & LOGIC RESERVE", 12, 48);
    g.font = "600 8px JetBrains Mono, monospace";
    g.fillText(Math.random().toString(36).slice(2, 8).toUpperCase(), 12, 59);
    g.font = "800 11px Inter, sans-serif";
    g.fillText(n.v, w - 26 - g.measureText(n.v).width / 2, 16);
    return { img: c, w, h };
  }

  function makeCoin() {
    const s = 40, c = document.createElement("canvas");
    c.width = c.height = s * 2;
    const g = c.getContext("2d");
    g.scale(2, 2);
    const grad = g.createRadialGradient(14, 12, 2, 20, 20, 20);
    grad.addColorStop(0, "#fff3c4"); grad.addColorStop(0.5, "#e6b84a"); grad.addColorStop(1, "#9c7420");
    g.fillStyle = grad;
    g.beginPath(); g.arc(20, 20, 19, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#7a5a14"; g.lineWidth = 1.2;
    g.beginPath(); g.arc(20, 20, 15.5, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#6b4d0e"; g.font = "800 17px Inter, sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("₹", 20, 21);
    return { img: c, w: s, h: s, coin: true };
  }

  function init() {
    canvas = document.getElementById("rain");
    ctx = canvas.getContext("2d");
    if (!ctx.roundRect && CanvasRenderingContext2D.prototype.rect) {
      CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
    }
    NOTES.forEach((n) => sprites.push(makeNote(n)));
    for (let i = 0; i < 3; i++) sprites.push(makeCoin());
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
  function play(onCover) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || running) {
      onCover && onCover();
      return Promise.resolve();
    }
    running = true;
    const curtain = document.getElementById("curtain");
    const count = Math.round(Math.min(90, 40 + W / 22));
    const items = [];
    for (let i = 0; i < count; i++) {
      const sp = sprites[Math.floor(Math.random() * sprites.length)];
      const scale = sp.coin ? 0.7 + Math.random() * 0.6 : 0.55 + Math.random() * 0.6;
      items.push({
        sp, scale,
        x: Math.random() * W,
        y: -120 - Math.random() * H * 0.9,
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
    curtain.classList.add("on");

    return new Promise((resolve) => {
      const start = performance.now();
      let covered = false;
      const DURATION = 1700;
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
          ctx.scale(p.scale * Math.cos(p.flip), p.scale);
          ctx.drawImage(p.sp.img, -p.sp.w / 2, -p.sp.h / 2, p.sp.w, p.sp.h);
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

  return { init, play };
})();
