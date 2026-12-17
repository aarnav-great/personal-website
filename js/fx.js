/* Small effects: theme toggle, intro, scroll reveals, count-up, toasts, one hidden easter egg. */
window.Fx = (function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function toast(html, cls = "") {
    const t = document.createElement("div");
    t.className = "toast " + cls;
    t.innerHTML = html;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add("out"), 3000);
    setTimeout(() => t.remove(), 3500);
  }

  function theme() {
    document.getElementById("theme").addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      localStorage.setItem("theme", next);
    });
    // Follow the system setting until the visitor picks one.
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
      if (!localStorage.getItem("theme")) document.documentElement.dataset.theme = e.matches ? "dark" : "light";
    });
  }

  function intro() {
    const el = document.getElementById("intro");
    return new Promise((done) => {
      const finish = () => { el.classList.add("done"); setTimeout(() => el.remove(), 450); done(); };
      if (reduce || sessionStorage.getItem("seenIntro")) return finish();
      sessionStorage.setItem("seenIntro", "1");
      el.addEventListener("click", finish, { once: true });
      setTimeout(finish, 1100);
    });
  }

  function konami() {
    const code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    let i = 0;
    addEventListener("keydown", (e) => {
      i = e.key === code[i] ? i + 1 : (e.key === code[0] ? 1 : 0);
      if (i === code.length) {
        i = 0;
        window.Rain.play(null, { count: 200, curtain: false });
        toast("🎉 You found the secret. Infinite liquidity unlocked.", "gold");
      }
    });
  }

  function reveal(root) {
    const els = root.querySelectorAll(".card, .stat, .ach");
    els.forEach((el, i) => { el.classList.add("reveal"); el.style.setProperty("--i", i % 4); });
    if (reduce) return els.forEach((el) => { el.classList.add("in"); el.querySelectorAll("[data-count]").forEach((c) => (c.textContent = c.dataset.count)); });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        io.unobserve(en.target);
        en.target.querySelectorAll("[data-count]").forEach(countUp);
      });
    }, { threshold: 0.12 });
    els.forEach((el) => io.observe(el));
  }

  function countUp(el) {
    const raw = el.dataset.count, m = raw.match(/^([\d.,]+)(.*)$/);
    if (!m) { el.textContent = raw; return; }
    const target = parseFloat(m[1].replace(/,/g, "")), suffix = m[2], t0 = performance.now();
    (function step(t) {
      const k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(target * e).toLocaleString("en-IN") + suffix;
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  function init() { theme(); konami(); }
  function page(name, root) { reveal(root); }

  return { init, intro, page, toast };
})();
