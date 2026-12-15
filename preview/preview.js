const root = document.querySelector("#app");
const sections = {
  venture: [
    ["Your path", "path", "◇"],
    ["Knowledge", "knowledge", "▤"],
    ["Documents", "documents", "▧"],
    ["Recordings", "recordings", "▷"],
    ["Human help", "help", "◉"],
    ["Venture", "settings", "▦"],
  ],
  eir: [
    ["Personas & knowledge", "personas", "♙"],
    ["EIRs", "eirs", "♧"],
    ["Lessons to review", "lessons", "◇"],
    ["Calibration reviews", "reviews", "☑"],
    ["Inbox", "inbox", "▤"],
  ],
  program: [
    ["Portfolio", "portfolio", "▥"],
    ["Ventures", "ventures", "▦"],
    ["vEIRs & assignments", "assignments", "◇"],
    ["Resources", "resources", "▤"],
    ["Escalations", "escalations", "⚑"],
  ],
  admin: [
    ["People & access", "principals", "♙"],
    ["Settings", "settings", "⚙"],
    ["Usage", "usage", "▥"],
    ["Audit log", "audit", "▤"],
  ],
};
let state = { workspace: "venture", page: "home", messages: [] };
const titles = {
  path: ["Your path", "See where you are and decide what comes next."],
  knowledge: [
    "Knowledge",
    "The context your mentor can use to support your venture.",
  ],
  documents: ["Documents", "Bring your venture materials together."],
  recordings: ["Recordings", "Your saved call recordings."],
  help: ["Human help", "Connect with a person from your program."],
  settings: ["Venture", "Your venture details, goals, and team."],
  personas: [
    "Personas & knowledge",
    "Create and manage mentor personas and their knowledge.",
  ],
  eirs: ["EIRs", "Manage the program’s entrepreneurs in residence."],
  lessons: ["Lessons to review", "Review lessons suggested from coaching."],
  reviews: [
    "Calibration reviews",
    "Review coaching responses and improve quality.",
  ],
  inbox: ["Inbox", "See requests that need a human response."],
  portfolio: ["Portfolio", "A view of ventures across your program."],
  ventures: ["Ventures", "Manage ventures in your program."],
  assignments: ["vEIRs & assignments", "Connect ventures with their mentors."],
  resources: ["Resources", "Manage resources available to entrepreneurs."],
  escalations: ["Escalations", "Review and route requests for human support."],
  principals: ["People & access", "Manage people, roles, and access codes."],
  usage: ["Usage", "Understand platform activity."],
  audit: ["Audit log", "Review administrative activity."],
};
const examples = {
  "venture/path": [
    [
      "Discovery",
      "Interview five library staff about how they measure room availability.",
      "In progress",
    ],
    ["Explore", "Run a small pilot and track repeat use.", "Next"],
    [
      "Build",
      "Review which outcome would justify expanding the pilot.",
      "Later",
    ],
  ],
  "venture/knowledge": [
    [
      "Memory",
      "QuietQuad is testing whether library users will come back to check room availability.",
      "1 item",
    ],
    [
      "Notebook",
      "Current focus: define the pilot’s success threshold.",
      "Updated today",
    ],
    [
      "Conversations",
      "What should our two-library pilot prove first?",
      "1 saved",
    ],
    ["Evidence", "Interview notes from two campus libraries.", "1 source"],
  ],
  "venture/documents": [
    [
      "exam-week-interview-synthesis.md",
      "Private to QuietQuad · Markdown",
      "Ready to read",
    ],
  ],
  "venture/recordings": [
    ["Pilot planning call", "Personal recording · 02:34", "Playback preview"],
  ],
  "venture/help": [
    [
      "Ask a human EIR",
      "Choose what to share with your program and preview the request summary.",
      "New request",
    ],
    [
      "Pilot review",
      "Feedback requested on the two-library trial design.",
      "Awaiting reply",
    ],
  ],
  "venture/settings": [
    [
      "QuietQuad",
      "Goal: Validate demand for quieter library study space.",
      "Discovery",
    ],
    ["Team", "Maya · Founder", "1 member"],
  ],
  "eir/personas": [
    ["Foundry Guide", "Program guide · v1", "Active"],
    ["Corin’s vEIR", "Coaching persona · v1 · Consent on file", "Active"],
  ],
  "eir/eirs": [["Corin", "Portfolio: QuietQuad", "Available"]],
  "eir/lessons": [
    [
      "Test a tactic before committing",
      "Proposed program lesson from a sample coaching session.",
      "Needs review",
    ],
  ],
  "eir/reviews": [
    [
      "Pilot success criteria",
      "Check that the reply grounds its suggestions in the founder’s evidence.",
      "Queued",
    ],
  ],
  "eir/inbox": [
    [
      "QuietQuad pilot review",
      "Founder asked for feedback on the trial design.",
      "Open",
    ],
  ],
  "program/portfolio": [
    ["QuietQuad", "Community research and space availability", "Discovery"],
  ],
  "program/ventures": [["QuietQuad", "Maya · Founder", "Active"]],
  "program/assignments": [["QuietQuad", "Assigned to Corin’s vEIR", "Active"]],
  "program/resources": [
    [
      "Interview planning worksheet",
      "Program resource · Discovery",
      "Published",
    ],
  ],
  "program/escalations": [
    [
      "QuietQuad pilot review",
      "Route the founder’s request to an available EIR.",
      "Open",
    ],
  ],
  "admin/principals": [
    ["Maya", "QuietQuad · Founder", "Active"],
    ["Local Owner", "Platform administrator", "Active"],
  ],
  "admin/settings": [
    ["Program identity", "Ain · demo workspace", "Sample"],
    ["Media features", "Voice and video configuration", "Disabled"],
  ],
  "admin/usage": [
    [
      "Coaching turns",
      "Synthetic activity in the example workspace",
      "12 this week",
    ],
  ],
  "admin/audit": [
    ["Access code issued", "Sample owner · QuietQuad founder account", "Today"],
  ],
};
function esc(s) {
  return s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function landing() {
  root.innerHTML = `<div class="landing"><nav><div class="brand"><span class="mark">▥</span> Foundry Ascent</div><button class="primary" data-action="signin">Sign in</button></nav><div class="hero"><h1>Think it through with someone who <em>remembers.</em></h1><p>Meet Thomas, an AI mentor whose coaching approach the program wrote and approved. He answers what you ask, tests your claims against evidence, and brings in a person when it matters.</p><button class="primary" data-action="signin">Get started</button><p class="notice">Thomas is an AI mentor. A person from the program is there when you need one.</p></div></div>`;
}
function signin() {
  root.innerHTML = `<div class="signin"><aside><div class="brand"><span class="mark">▥</span> Foundry Ascent</div><h1>Pick up where you left off.</h1><p>A thoughtful partner for the work of building.</p></aside><div class="form"><h1>Sign in to Foundry Ascent</h1><p>Enter your access code to continue.</p><label>Access code<input placeholder="Enter your access code"></label><button class="primary" data-action="enter">Sign in</button><p class="notice">Interface reference · Use any text to explore the sample workspace.</p></div></div>`;
}
function render() {
  const items = sections[state.workspace];
  const nav = items
    .map(
      ([label, id, icon]) =>
        `<a href="#${id}" class="nav ${state.page === id ? "active" : ""}" data-page="${id}"><span class="icon">${icon}</span>${label}</a>`,
    )
    .join("");
  let content;
  if (state.page === "home") {
    content = `<div class="welcome"><div class="mentor">C</div><span class="badge">Corin · vEIR</span><h1>Welcome back, Maya</h1><p>What would you like to work through today?</p><div class="composer"><textarea id="message" placeholder="Message Corin · vEIR"></textarea><div class="tools"><span>＋ &nbsp; Auto ⌄</span><button class="send" data-action="send" aria-label="Send">↑</button></div></div><p class="notice">Remember &nbsp; · &nbsp; Private</p><div class="chips"><button class="chip" data-suggest="Help me plan my next step">Plan my next step</button><button class="chip" data-suggest="Help me prepare for a conversation">Prepare for a conversation</button></div>${state.messages.map((m) => `<div class="card" style="text-align:left;margin-top:14px"><strong>You</strong><p>${esc(m)}</p><strong>Corin</strong><p>This interface reference uses sample content. Connect a coaching service to provide a response.</p></div>`).join("")}</div>`;
  } else if (state.page === "conversation") {
    content = `<h1>Pilot design and next steps</h1><p>Corin · vEIR</p><div class="records">
      <div class="record"><div><strong>Maya</strong><p>What should our two-library pilot prove first?</p></div></div>
      <div class="record"><div><strong>Corin</strong><p>Pick one question: will students come back after they check for a quiet room once? Run the pilot at two libraries and count repeat visits. Decide what would make the result strong enough to keep going before the trial starts.</p>
      <details><summary>Sources &amp; reasoning</summary><p>Sample evidence: library interview notes and the pilot draft.</p></details></div></div>
      <div class="record"><label><input type="checkbox"> Write the success threshold before the pilot starts.</label></div>
      </div>`;
  } else {
    const [title, desc] = titles[state.page] || [
      "Settings",
      "Manage your workspace.",
    ];
    const rows = examples[`${state.workspace}/${state.page}`] ?? [];
    content = `<h1>${title}</h1><p>${desc}</p><div class="records">${rows
      .map(
        ([name, summary, status]) =>
          `<div class="record"><div><strong>${name}</strong><p>${summary}</p></div><span class="record-status">${status}</span></div>`,
      )
      .join("")}</div>`;
  }
  root.innerHTML = `<div class="shell"><aside class="sidebar" id="sidebar"><div class="brand"><span class="mark">▥</span> Foundry Ascent</div><div class="switch"><span class="avatar">${state.workspace === "venture" ? "Q" : state.workspace[0].toUpperCase()}</span><select id="workspace" aria-label="Choose workspace"><option value="venture">QuietQuad · Discovery</option><option value="eir">EIR studio</option><option value="program">Program</option><option value="admin">Admin</option></select></div>${state.workspace === "venture" ? '<a class="nav" href="#home" data-page="home"><span class="icon">＋</span>New chat</a><a class="nav" href="#voice" data-action="call"><span class="icon">◉</span>Voice</a><a class="nav" href="#video" data-action="call"><span class="icon">▣</span>Video</a><a class="nav" href="#search" data-action="search"><span class="icon">⌕</span>Search <span style="margin-left:auto">⌘K</span></a><div class="section">Recent</div><a class="nav" href="#conversation" data-page="conversation">Pilot design and next steps</a><div class="section">Venture</div>' : '<div class="section">Workspace</div>'}${nav}<div class="bottom"><span class="avatar">M</span><span>Maya<br><small>Founder</small></span></div></aside><main class="main"><header class="top"><button class="btn mobile" data-action="menu">☰</button><span>${state.workspace === "venture" ? "QuietQuad" : state.workspace.toUpperCase()}</span><span class="notice">Sample interface · <a href="../START-HERE.html">Handoff guide</a></span></header><div class="content">${content}</div></main></div>`;
  document.querySelector("#workspace").value = state.workspace;
}
root.addEventListener("change", (e) => {
  if (e.target.id === "workspace") {
    state.workspace = e.target.value;
    state.page =
      state.workspace === "venture" ? "home" : sections[state.workspace][0][1];
    render();
  }
});
root.addEventListener("click", (e) => {
  const x = e.target.closest("[data-action],[data-page],[data-suggest]");
  if (!x) return;
  e.preventDefault();
  if (x.dataset.page) {
    state.page = x.dataset.page;
    render();
    return;
  }
  if (x.dataset.suggest) {
    document.querySelector("#message").value = x.dataset.suggest;
    return;
  }
  switch (x.dataset.action) {
    case "signin":
      signin();
      break;
    case "enter":
      state.page = "home";
      render();
      break;
    case "menu":
      document.querySelector("#sidebar").classList.toggle("open");
      break;
    case "send": {
      const v = document.querySelector("#message").value.trim();
      if (v) {
        state.messages.push(v);
        render();
      }
      break;
    }
    case "call":
      alert(
        "Voice and video are represented in this interface reference. Connect the original call services to enable them.",
      );
      break;
    case "search":
      alert("Search is represented in this interface reference.");
      break;
  }
});
landing();
