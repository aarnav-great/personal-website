/* ==========================================================
   EDIT THIS FILE to put in your own details.
   Everything on Home, About, CV, Projects and Achievements
   is read from here. No other file needs to change.
   ========================================================== */
window.PROFILE = {
  name: "Your Name",
  handle: "yourname",                    // shown in the nav prompt: ~$ yourname_
  role: "Chartered Accountant · Company Secretary · Builder",
  tagline: "Where balance sheets meet bash scripts.",
  location: "India",
  email: "you@example.com",
  phone: "+91 00000 00000",
  links: [
    { label: "LinkedIn", url: "https://www.linkedin.com/in/yourname" },
    { label: "GitHub",   url: "https://github.com/yourname" },
    { label: "X",        url: "https://x.com/yourname" }
  ],

  // Home page "terminal" lines (typed one after another)
  heroLines: [
    "whoami",
    "cat interests.txt  →  corporate law · taxation · markets · code",
    "./compound --rate=curiosity --years=forever"
  ],

  // Home page stat tiles
  stats: [
    { value: "10+", label: "years in finance & compliance" },
    { value: "250+", label: "companies advised" },
    { value: "12",  label: "side projects shipped" },
    { value: "∞",   label: "cups of chai" }
  ],

  /* ---------- About: the friendly version (for everyone) ---------- */
  story: [
    "I'm a professional who lives at the junction of <b>economics</b> and <b>technology</b>. By day I read the Companies Act and the Income-tax Act so my clients don't have to; by night I write code that turns that knowledge into tools.",
    "I believe compliance should feel like good software: predictable, fast and boringly reliable. That belief has me automating due-date calendars, building dashboards for MCA filings and teaching spreadsheets to behave like databases.",
    "Outside work: long-form reading on monetary policy, the occasional cricket match, and an ever-growing list of half-finished side projects."
  ],
  fun: [
    ["Currently reading", "The Ascent of Money — Niall Ferguson"],
    ["Favourite section", "Section 2(76) — related parties, it's always related parties"],
    ["Editor", "VS Code, dark theme, obviously"],
    ["Coffee or chai", "Cutting chai, twice"]
  ],

  /* ---------- About: the professional version (CV) ---------- */
  summary: "Qualified Chartered Accountant and Company Secretary with experience across corporate law, direct taxation, audit and secretarial compliance. Combines domain depth with hands-on technology skills to automate compliance workflows and build decision tools for finance teams.",
  experience: [
    {
      title: "Practising Company Secretary & Chartered Accountant",
      org: "Your Firm Name",
      period: "2019 — Present",
      points: [
        "Advise private and listed companies on Companies Act, 2013 compliance, ROC/MCA filings and board processes.",
        "Handle income-tax assessments, notices and appeals; tax planning for companies and individuals.",
        "Built an internal compliance tracker that cut missed due dates to zero."
      ]
    },
    {
      title: "Senior Associate — Audit & Advisory",
      org: "Previous Firm",
      period: "2015 — 2019",
      points: [
        "Statutory and internal audits for manufacturing and services clients.",
        "Prepared tax audit reports and transfer-pricing documentation."
      ]
    }
  ],
  education: [
    { title: "Chartered Accountant (CA)", org: "The Institute of Chartered Accountants of India", period: "20XX" },
    { title: "Company Secretary (CS)", org: "The Institute of Company Secretaries of India", period: "20XX" },
    { title: "B.Com", org: "Your University", period: "20XX" }
  ],
  skills: {
    "Law & Tax": ["Companies Act, 2013", "Income-tax Act, 2025", "SEBI LODR", "FEMA", "GST"],
    "Finance": ["Audit", "Valuation", "Financial modelling", "Ind AS"],
    "Tech": ["Python", "JavaScript", "SQL", "Excel / Power Query", "Power BI"]
  },
  languages: ["English", "Hindi", "Gujarati"],

  /* ---------- Projects ---------- */
  projects: [
    {
      name: "ROC Due-Date Bot",
      desc: "A calendar bot that reads a company's profile and produces every MCA/ROC due date for the year, with reminders.",
      tags: ["Python", "Companies Act"],
      link: "https://github.com/yourname/roc-bot",
      metric: "+38% on-time filings"
    },
    {
      name: "Tax Regime Calculator",
      desc: "Compare old vs new regime under the Income-tax Act, 2025 with a clean breakdown of slabs, rebate and surcharge.",
      tags: ["JavaScript", "Income-tax"],
      link: "#",
      metric: "5k+ calculations"
    },
    {
      name: "Inflation Lens",
      desc: "Visualises how CPI inflation erodes savings over time, with RBI repo-rate overlays.",
      tags: ["D3.js", "Economics"],
      link: "#",
      metric: "Open source"
    },
    {
      name: "Board Resolution Generator",
      desc: "Template engine that drafts board and general meeting resolutions from a short form.",
      tags: ["Node.js", "Secretarial"],
      link: "#",
      metric: "120+ templates"
    }
  ],

  /* ---------- Achievements (newest first) ---------- */
  achievements: [
    { year: "2025", title: "Speaker — Tech in Compliance", detail: "Talk on automating secretarial compliance at a regional study circle." },
    { year: "2023", title: "Published article", detail: "On beneficial ownership disclosures under Section 90." },
    { year: "2020", title: "Qualified Company Secretary", detail: "Cleared CS Professional in the first attempt." },
    { year: "2018", title: "Qualified Chartered Accountant", detail: "Cleared CA Final." },
    { year: "2015", title: "Hackathon finalist", detail: "Built a GST reconciliation tool in 24 hours." }
  ]
};
