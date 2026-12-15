/* Interactive terminal on the home page. Visitors can type commands. */
window.Terminal = (function () {
  const P = () => window.PROFILE;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
  const esc = (s) => window.MD.esc(String(s));

  /* Rough new-regime tax for a resident individual (Income-tax Act, 2025, s. 202).
     Slabs, s. 87A-style rebate up to ₹12L with marginal relief, 4% cess. No surcharge. */
  function newRegimeTax(income) {
    const slabs = [[400000, 0], [800000, 0.05], [1200000, 0.10], [1600000, 0.15], [2000000, 0.20], [2400000, 0.25], [Infinity, 0.30]];
    let tax = 0, prev = 0;
    for (const [upto, rate] of slabs) {
      if (income > prev) tax += (Math.min(income, upto) - prev) * rate;
      prev = upto;
    }
    if (income <= 1200000) tax = 0;
    else tax = Math.min(tax, income - 1200000); // marginal relief around the rebate limit
    return tax * 1.04;
  }

  const COMMANDS = {
    help: () => [
      "Available commands:",
      "  <b>whoami</b>               who is this person?",
      "  <b>ls</b>                   list pages",
      "  <b>cd</b> &lt;page&gt;            go to a page (about, projects, achievements, blog)",
      "  <b>cv</b>                   open the professional CV",
      "  <b>tax</b> &lt;income&gt;         rough new-regime tax estimate",
      "  <b>compound</b> &lt;P&gt; &lt;r%&gt; &lt;yrs&gt;   future value of an investment",
      "  <b>money</b>                make it rain",
      "  <b>chai</b>                 refuel",
      "  <b>sudo collaborate</b>     work with me",
      "  <b>clear</b>                clear the screen"
    ],
    whoami: () => [`<b>${P().name}</b> — ${P().role}`, `<span class="dim">${P().tagline}</span>`],
    ls: () => ["<span class='g'>home/  about/  projects/  achievements/  blog/</span>  cv.pdf  secrets.txt"],
    cat: (a) => a[0] === "secrets.txt"
      ? ["cat: secrets.txt: Permission denied. Nice try though. 🕵️", "<span class='dim'>hint: some people remember ↑ ↑ ↓ ↓ ← → ← → B A</span>"]
      : [`cat: ${esc(a[0] || "")}: try <b>cd</b> instead`],
    cd: (a) => {
      const page = (a[0] || "").replace(/[/.~]/g, "");
      if (!["home", "about", "projects", "achievements", "blog"].includes(page)) return [`cd: no such page: ${esc(page)}`];
      setTimeout(() => (location.hash = "#/" + page), 300);
      return [`<span class='g'>→ navigating to /${page}</span>`];
    },
    cv: () => { setTimeout(() => (location.hash = "#/about/cv"), 300); return ["<span class='g'>→ opening CV…</span>"]; },
    tax: (a) => {
      const inc = Number(String(a[0] || "").replace(/[,₹]/g, ""));
      if (!inc || inc < 0) return ["usage: tax 1500000"];
      const t = newRegimeTax(inc);
      return [
        `Taxable income : ${inr(inc)}`,
        `Tax + 4% cess  : <b class='y'>${inr(t)}</b>  (${((t / inc) * 100).toFixed(2)}% effective)`,
        "<span class='dim'>New regime, resident individual, before surcharge. A rough estimate, not advice.</span>"
      ];
    },
    compound: (a) => {
      const [p, r, y] = a.map(Number);
      if (!p || !r || !y) return ["usage: compound 100000 12 10   (principal, % per year, years)"];
      const fv = p * Math.pow(1 + r / 100, y);
      const bar = "█".repeat(Math.min(40, Math.round((fv / p) * 4)));
      return [`${inr(p)} @ ${r}% for ${y} yrs → <b class='g'>${inr(fv)}</b>`, `<span class='g'>${bar}</span> ${(fv / p).toFixed(2)}×`, "<span class='dim'>The eighth wonder of the world.</span>"];
    },
    money: () => { window.Rain.play(null, { count: 160, curtain: false }); return ["💸 printing… (RBI has been notified)"]; },
    rain: () => COMMANDS.money(),
    chai: () => ["   ( (", "    ) )", "  ........", "  |      |]  ☕ cutting chai served. productivity +42%", "  \\      /", "   `----'"],
    coffee: () => ["418 I'm a teapot. Try <b>chai</b>."],
    sudo: (a) => ["collaborate", "hire-me"].includes(a.join(" "))
      ? ["[sudo] password for visitor: ********", "<span class='g'>✔ Access granted.</span>", `Reach out: <a href="mailto:${P().email}">${P().email}</a>`]
      : a[0] === "admin" ? (setTimeout(() => (location.hash = "#/admin"), 300), ["<span class='g'>→ opening admin…</span>"])
      : ["sudo: permission denied — this incident will be reported to the auditor."],
    hire: () => ["did you mean: <b>sudo collaborate</b>?"],
    "balance-sheet": () => [
      "<b>Personal balance sheet</b> <span class='dim'>(as at today)</span>",
      "  Liabilities                    ₹ | Assets                          ₹",
      "  Unread books                  42 | Curiosity (non-depreciating)    ∞",
      "  Half-finished projects        17 | Ideas in the pipeline          99",
      "  Pending homework               ?? | Goodwill (not recognised)       —",
      "<span class='dim'>Dr = Cr. Mostly.</span>"
    ],
    date: () => [new Date().toString()],
    echo: (a) => [esc(a.join(" "))],
    exit: () => ["There is no exit. Only compounding."],
    rm: () => ["rm: refusing to delete the books. Section 128 says keep them for 8 years. 📚"],
    sensex: () => ["📈 Up, down, up again. Long term: up. Not investment advice."]
  };

  function mount(el) {
    if (!el) return;
    const out = el.querySelector(".term-out");
    const input = el.querySelector("input");
    const history = []; let hIdx = 0;

    function print(lines, cls) {
      lines.forEach((l) => {
        const d = document.createElement("div");
        if (cls) d.className = cls;
        d.innerHTML = l;
        out.appendChild(d);
      });
      out.scrollTop = out.scrollHeight;
    }

    async function intro() {
      for (const line of P().heroLines) {
        const row = document.createElement("div");
        row.innerHTML = `<span class="ps">${P().handle}@ledger:~$</span> <span></span>`;
        out.appendChild(row);
        const span = row.lastChild;
        for (const ch of line) { if (!document.body.contains(el)) return; span.textContent += ch; await sleep(20); }
        await sleep(220);
      }
      print(["<span class='dim'>Type <b>help</b> and press Enter. Go on, it's interactive.</span>"]);
      el.classList.add("ready");
    }

    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp") { if (hIdx > 0) input.value = history[--hIdx]; e.preventDefault(); return; }
      if (e.key === "ArrowDown") { input.value = history[++hIdx] || ""; hIdx = Math.min(hIdx, history.length); return; }
      if (e.key !== "Enter") return;
      const raw = input.value.trim();
      input.value = "";
      if (!raw) return;
      history.push(raw); hIdx = history.length;
      print([`<span class="ps">${P().handle}@ledger:~$</span> ${esc(raw)}`]);
      const [cmd, ...args] = raw.split(/\s+/);
      if (cmd.toLowerCase() === "clear") { out.innerHTML = ""; return; }
      const fn = COMMANDS[cmd.toLowerCase()];
      print(fn ? fn(args) : [`command not found: ${esc(cmd)} — try <b>help</b>`], fn ? "" : "err");
    });
    el.addEventListener("click", () => input.focus({ preventScroll: true }));
    intro();
  }

  return { mount };
})();
