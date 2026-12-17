/* Home hero "vault": a 3D credit card that splits apart as you scroll.
   1. A credit card floats in the hero and tilts towards the pointer.
   2. Scrolling slices it into thin strips that peel apart.
   3. The strips flip into silver strands with glowing gold tips and flow across the screen.
   4. The strands wind into a spinning spiral around a rupee coin.
   Scrolling back up plays it in reverse. Pure CSS 3D transforms, no libraries. */
window.Vault = (() => {
  const N = 36;
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  function face(P) {
    const esc = window.MD.esc;
    return `<div class="cc-face">
      <span class="cc-wm">₹</span>
      <span class="cc-brand">PaisaPath</span><span class="cc-tier">Foundation</span>
      <i class="cc-chip"></i><i class="cc-nfc"></i>
      <span class="cc-num">2026&nbsp; ••••&nbsp; ••••&nbsp; 0010</span>
      <span class="cc-name">${esc((P.name || "").toUpperCase())}</span>
      <span class="cc-exp"><small>VALID<br>THRU</small> ∞</span>
    </div>`;
  }

  function markup(P, hero) {
    if (reduce()) return `<section class="hero">${hero}<div class="hero-pic"><div class="cc-static">${face(P)}</div></div></section>`;
    const f = face(P);
    let strips = "";
    for (let i = 0; i < N; i++) strips += `<div class="sl" style="--i:${i}"><div class="f">${f}</div><div class="b"></div></div>`;
    return `
    <section class="vault" id="vault">
      <div class="vault-stage">
        <div class="hero">${hero}<div class="hero-pic"><div class="vault-slot"></div><span class="vault-hint">Scroll ↓</span></div></div>
        <div class="vault-cards"><div class="vault-tilt">${strips}</div><div class="vault-coin">₹</div></div>
        <div class="vault-cap"><small>${window.MD.esc(P.role || "")}</small><h2>${window.MD.esc(P.tagline || "")}</h2></div>
      </div>
    </section>`;
  }

  /* ---- maths helpers ---- */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  // Each strip starts a little after the previous one, so they move as a wave.
  const stagger = (t, order) => ease(clamp((t - order * 0.45) / 0.55));
  const mix = (A, B, t) => { const o = {}; for (const k in A) o[k] = lerp(A[k], B[k], t); return o; };
  const bez = (P, t) => {
    const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return [a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1]];
  };

  function mount(root) {
    if (!root) return;
    const stage = root.querySelector(".vault-stage");
    const slot = root.querySelector(".vault-slot");
    const box = root.querySelector(".vault-cards");
    const tilt = root.querySelector(".vault-tilt");
    const strips = [...root.querySelectorAll(".sl")];
    const coin = root.querySelector(".vault-coin");
    const copy = root.querySelector(".hero-copy");
    const hint = root.querySelector(".vault-hint");
    const cap = root.querySelector(".vault-cap");
    const nav = document.querySelector(".nav");
    let L = null, cur = 0, raf = 0, last = performance.now(), spin = 0, flow = 0, t0 = performance.now();
    let aim = { x: 0, y: 0 }, tl = { x: 0, y: 0 };

    function layout() {
      document.documentElement.style.setProperty("--navh", (nav ? nav.offsetHeight : 64) + "px");
      const s = stage.getBoundingClientRect(), r = slot.getBoundingClientRect();
      const W = s.width, H = s.height, phone = W < 640;
      const CW = r.width, CH = CW / 1.586, sw = CW / N;
      box.style.setProperty("--cw", CW + "px");
      box.style.setProperty("--ch", CH + "px");
      box.style.setProperty("--sw", sw + "px");
      const px = r.left - s.left, py = r.top - s.top + (r.height - CH) / 2;
      tilt.style.transformOrigin = `${px + CW / 2}px ${py + CH / 2}px`;
      const cx = phone ? W / 2 : W * 0.66, cy = phone ? H * 0.4 : H * 0.5;
      const m = Math.min(phone ? W * 0.92 : W * 0.58, H * (phone ? 0.6 : 0.88));
      const path = phone
        ? [[-0.3 * W, 0.98 * H], [0.6 * W, 1.05 * H], [0.35 * W, 0.0 * H], [1.3 * W, 0.08 * H]]
        : [[-0.15 * W, 0.95 * H], [0.38 * W, 1.0 * H], [0.5 * W, 0.05 * H], [1.15 * W, 0.18 * H]];
      L = { W, H, CW, CH, sw, px, py, cx, cy, m, phone, path };
    }

    function frames(i) {
      const { CW, CH, sw, px, py, cx, cy, m, phone, path } = L;
      const mid = (i - (N - 1) / 2) / N; // -0.5 … 0.5 across the card
      const K0 = { x: px + (i + 0.5) * sw, y: py + CH / 2, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1 };
      // peel apart: strips fan out sideways and lift towards you
      const K1 = {
        x: K0.x + mid * CW * 0.55 + (rnd(i, 1) - 0.5) * 20, y: K0.y + (rnd(i, 2) - 0.5) * CH * 0.5 + Math.abs(mid) * -40,
        z: 40 + rnd(i, 3) * 180, rx: (rnd(i, 4) - 0.5) * 50, ry: mid * 60, rz: mid * 40 + (rnd(i, 5) - 0.5) * 16, sx: 1, sy: 1.05
      };
      // stream: flipped over (silver side), stretched along a flowing curve
      const u = (i / N + flow) % 1;
      const [bx, by] = bez(path, u), [ax, ay] = bez(path, Math.min(1, u + 0.01));
      const ang = Math.atan2(ay - by, ax - bx);
      const off = (rnd(i, 6) - 0.5) * (phone ? 80 : 140);
      const K2 = {
        x: bx - Math.sin(ang) * off, y: by + Math.cos(ang) * off, z: (rnd(i, 7) - 0.5) * 220,
        rx: 0, ry: 180, rz: (ang * 180) / Math.PI - 90, sx: 0.55, sy: (phone ? 1.0 : 1.25) * (1 + rnd(i, 8) * 0.4)
      };
      // spiral: strands point outwards from the coin, twisted, slowly turning
      const a = (i / N) * 360 + spin;
      const ar = (a * Math.PI) / 180, rad = m * 0.27;
      const K3 = {
        x: cx + Math.cos(ar) * rad, y: cy + Math.sin(ar) * rad, z: 0,
        rx: 0, ry: 180, rz: a - 90 + 24, sx: 0.75, sy: (m * 0.34) / CH
      };
      return [K0, K1, K2, K3];
    }

    function draw(p, now) {
      const a = seg(p, 0.03, 0.24), b = seg(p, 0.24, 0.55), c = seg(p, 0.55, 0.85);
      for (let i = 0; i < N; i++) {
        const [K0, K1, K2, K3] = frames(i);
        let S = mix(K0, K1, stagger(a, Math.abs((i - (N - 1) / 2) / N) * 2));
        if (b > 0) S = mix(S, K2, stagger(b, i / N));
        if (c > 0) S = mix(S, K3, stagger(c, 1 - i / N));
        strips[i].style.transform =
          `translate3d(${(S.x - L.sw / 2).toFixed(1)}px,${(S.y - L.CH / 2).toFixed(1)}px,${S.z.toFixed(1)}px)` +
          ` rotateZ(${S.rz.toFixed(2)}deg) rotateX(${S.rx.toFixed(2)}deg) rotateY(${S.ry.toFixed(2)}deg) scale(${S.sx.toFixed(3)},${S.sy.toFixed(3)})`;
      }
      // whole-card float and pointer tilt, only while it is still a card
      const k = 1 - ease(a);
      const bob = Math.sin((now - t0) / 900);
      tilt.style.transform = `translateY(${(bob * 6 * k).toFixed(1)}px) rotateX(${((tl.y * -14 + 8 + bob * 2) * k).toFixed(2)}deg) rotateY(${((tl.x * 18 - 12) * k).toFixed(2)}deg)`;
      const cc = ease(seg(p, 0.7, 0.9));
      coin.style.transform = `translate(${L.cx}px,${L.cy}px) translate(-50%,-50%) scale(${cc.toFixed(3)}) rotateY(${((1 - cc) * 540).toFixed(1)}deg)`;
      root.classList.toggle("glow", p > 0.3);
      const fade = 1 - ease(seg(p, 0.12, 0.28));
      copy.style.opacity = fade.toFixed(3);
      copy.style.transform = `translateY(${((1 - fade) * -30).toFixed(1)}px)`;
      copy.style.visibility = fade < 0.02 ? "hidden" : "";
      hint.style.opacity = (1 - seg(p, 0, 0.04)).toFixed(3);
      const show = ease(seg(p, 0.78, 0.9));
      cap.style.opacity = show.toFixed(3);
      cap.style.transform = `translateY(${((1 - show) * 24).toFixed(1)}px)`;
    }

    function progress() {
      const r = root.getBoundingClientRect();
      return { p: clamp(-r.top / Math.max(1, r.height - stage.offsetHeight)), visible: r.bottom > 0 && r.top < innerHeight };
    }

    function tick(now) {
      if (!root.isConnected) { cancelAnimationFrame(raf); removeEventListener("resize", onResize); removeEventListener("pointermove", onMove); return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const { p, visible } = progress();
      if (visible) {
        cur += (p - cur) * Math.min(1, dt * 9);
        if (Math.abs(p - cur) < 0.0005) cur = p;
        flow = (flow + dt * 0.04) % 1;
        spin = (spin + dt * 10) % 360;
        tl.x += (aim.x - tl.x) * Math.min(1, dt * 5);
        tl.y += (aim.y - tl.y) * Math.min(1, dt * 5);
        draw(cur, now);
      }
      raf = requestAnimationFrame(tick);
    }

    const onResize = () => { layout(); draw(cur, performance.now()); };
    const onMove = (e) => { aim = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 }; };
    addEventListener("resize", onResize);
    addEventListener("pointermove", onMove, { passive: true });
    layout(); cur = progress().p; draw(cur, performance.now());
    root.classList.add("ready");
    raf = requestAnimationFrame(tick);
  }

  return { markup, mount };
})();
