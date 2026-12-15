/* Boot sequence: a fake terminal that "starts" the site. */
window.Boot = (function () {
  const LINES = [
    { t: "$ ssh guest@aarnav-kejriwal", d: 260, type: true },
    { t: "Connecting… handshake ok (AES-256, INR-secure)", d: 140 },
    { t: "", d: 60 },
    { t: "  ██▀▀▄  RUPEE-OS v20.26  ·  kernel: compound-interest", d: 40, cls: "gold" },
    { t: "  ██▄▄▀  “Debit the curious, credit the wise.”", d: 160, cls: "gold" },
    { t: "", d: 60 },
    { t: "[ OK ] Mounting /ledger ............................ done", d: 110, cls: "ok" },
    { t: "[ OK ] Loading module economics.ko ................. done", d: 110, cls: "ok" },
    { t: "[ OK ] Starting python3 · node · php · mysql ........ done", d: 110, cls: "ok" },
    { t: "[ OK ] Starting paisapath-foundation.service ....... active", d: 110, cls: "ok" },
    { t: "[ OK ] Reconciling trial balance ................... Dr = Cr", d: 120, cls: "ok" },
    { t: "[ OK ] Syncing market feed (NIFTY · SENSEX · INR)", d: 120, cls: "ok" },
    { t: "[ OK ] Compiling curiosity ......................... ∞", d: 160, cls: "warn" },
    { t: "", d: 40 },
    { t: "$ npm run portfolio", d: 200, type: true },
    { t: "PROGRESS", d: 0 },
    { t: "✔ Ready. Welcome aboard.", d: 380, cls: "ok" }
  ];

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let skipped = false;

  async function typeLine(el, text) {
    for (const ch of text) {
      if (skipped) { el.textContent = text; return; }
      el.textContent += ch;
      await sleep(18 + Math.random() * 28);
    }
  }

  async function progress(el) {
    const W = 32;
    for (let i = 0; i <= W; i++) {
      if (skipped) i = W;
      const pct = Math.round((i / W) * 100);
      el.textContent = "[" + "█".repeat(i) + "░".repeat(W - i) + "] " + String(pct).padStart(3) + "%  ₹" + (pct * 1234.56).toLocaleString("en-IN", { maximumFractionDigits: 2 });
      if (!skipped) await sleep(26);
    }
  }

  async function run() {
    const box = document.getElementById("boot");
    const log = document.getElementById("boot-log");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const skip = () => { skipped = true; };
    addEventListener("keydown", skip, { once: true });
    box.addEventListener("click", skip, { once: true });
    if (reduce) skipped = true;

    for (const l of LINES) {
      const row = document.createElement("div");
      if (l.cls) row.className = l.cls;
      log.appendChild(row);
      if (l.t === "PROGRESS") await progress(row);
      else if (l.type) await typeLine(row, l.t);
      else row.textContent = l.t;
      if (!skipped) await sleep(l.d);
    }
    box.classList.add("done");
    await sleep(skipped && reduce ? 0 : 550);
    box.remove();
  }

  return { run };
})();
