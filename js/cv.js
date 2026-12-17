/* CV view + "screenshot" animation + PDF download. */
window.CV = (function () {
  const P = () => window.PROFILE;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function sheet() {
    const p = P();
    const exp = p.experience.map((e) => `
      <div class="cv-item">
        <div class="cv-row"><b>${e.title}</b><span>${e.period}</span></div>
        <div class="cv-org">${e.org}</div>
        <ul>${(e.points || []).map((x) => `<li>${x}</li>`).join("")}</ul>
      </div>`).join("");
    const edu = p.education.map((e) => `
      <div class="cv-item">
        <div class="cv-row"><b>${e.title}</b><span>${e.period}</span></div>
        <div class="cv-org">${e.org}</div>
      </div>`).join("");
    const skills = (p.skills || []).map((sk) =>
      `<div class="cv-skill"><h5>${sk.group}</h5><p>${(sk.items || []).join(" · ")}</p></div>`).join("");
    const projects = (p.projects || []).slice(0, 3).map((x) => `<li><b>${x.name}</b> — ${x.desc}</li>`).join("");
    const ach = (p.achievements || []).slice(0, 4).map((a) => `<li><b>${a.year}</b> — ${a.title}</li>`).join("");

    return `
      <article class="cv-sheet" id="cv-sheet">
        <header class="cv-head">
          <div class="cv-id">
            ${p.photo ? `<img class="cv-photo" src="${p.photo}" alt="">` : ""}
            <div>
            <h2>${p.name}</h2>
            <div class="cv-role">${p.role}</div>
          </div>
          </div>
          <div class="cv-contact">
            ${[p.email, p.phone, p.location].filter(Boolean).map((x) => `<div>${x}</div>`).join("")}
            ${(p.links || []).map((l) => `<div>${l.url.replace(/^https?:\/\/(www\.)?/, "")}</div>`).join("")}
          </div>
        </header>
        <section><h4>Profile</h4><p>${p.summary}</p></section>
        ${p.experience && p.experience.length ? `<section><h4>${p.experienceTitle || "Experience"}</h4>${exp}</section>` : ""}
        <div class="cv-cols">
          <section><h4>Education &amp; Qualifications</h4>${edu}</section>
          <section><h4>Skills</h4>${skills}<h5 class="cv-lang">Languages</h5><p>${(p.languages || []).join(" · ")}</p></section>
        </div>
        <div class="cv-cols">
          ${projects ? `<section><h4>Selected Projects</h4><ul>${projects}</ul></section>` : ""}
          ${ach ? `<section><h4>Achievements</h4><ul>${ach}</ul></section>` : ""}
        </div>
      </article>`;
  }

  async function capture(el) {
    // html2canvas is loaded from a CDN; wait briefly if it is still arriving.
    for (let i = 0; i < 30 && !(window.html2canvas && window.jspdf); i++) await sleep(100);
    if (!(window.html2canvas && window.jspdf)) return null;
    return window.html2canvas(el, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
  }

  function savePdf(canvas) {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
    const pw = 210, ph = 297;
    const imgH = (canvas.height * pw) / canvas.width;
    const img = canvas.toDataURL("image/jpeg", 0.95);
    let y = 0;
    pdf.addImage(img, "JPEG", 0, y, pw, imgH);
    while (imgH + y > ph + 1) {
      y -= ph;
      pdf.addPage();
      pdf.addImage(img, "JPEG", 0, y, pw, imgH);
    }
    pdf.save(`CV_${P().name.replace(/\s+/g, "_")}.pdf`);
  }

  async function download(btn) {
    const el = document.getElementById("cv-sheet");
    if (!el || btn.disabled) return;
    btn.disabled = true;
    const label = btn.innerHTML;
    btn.innerHTML = "📸 capturing…";

    // 1. viewfinder brackets lock onto the sheet
    const frame = el.parentElement;
    frame.classList.add("snap-aim");
    const canvasP = capture(el);
    await sleep(700);

    // 2. shutter flash
    const flash = document.createElement("div");
    flash.className = "snap-flash";
    document.body.appendChild(flash);
    frame.classList.remove("snap-aim");
    frame.classList.add("snap-shot");
    const canvas = await canvasP;
    await sleep(120);

    // 3. the screenshot shrinks into a thumbnail and flies to the button
    if (canvas) {
      const r = el.getBoundingClientRect();
      const b = btn.getBoundingClientRect();
      const thumb = document.createElement("img");
      thumb.src = canvas.toDataURL("image/jpeg", 0.7);
      thumb.className = "snap-thumb";
      Object.assign(thumb.style, { left: r.left + "px", top: Math.max(r.top, 0) + "px", width: r.width + "px" });
      document.body.appendChild(thumb);
      await sleep(30);
      thumb.style.transform = "rotate(-4deg) scale(0.5)";
      await sleep(550);
      thumb.style.transition = "all .7s cubic-bezier(.6,-0.2,.7,1)";
      thumb.style.left = b.left + b.width / 2 - 20 + "px";
      thumb.style.top = b.top + "px";
      thumb.style.width = "40px";
      thumb.style.transform = "rotate(8deg) scale(1)";
      thumb.style.opacity = "0.2";
      await sleep(720);
      thumb.remove();
      savePdf(canvas);
      toast("✔ CV saved as PDF");
    } else {
      // Fallback when the PDF libraries could not load: browser print dialog ("Save as PDF").
      toast("Opening print dialog — choose “Save as PDF”");
      await sleep(400);
      window.print();
    }
    flash.remove();
    frame.classList.remove("snap-shot");
    btn.innerHTML = label;
    btn.disabled = false;
  }

  function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add("out"), 2200);
    setTimeout(() => t.remove(), 2700);
  }

  return { sheet, download };
})();
