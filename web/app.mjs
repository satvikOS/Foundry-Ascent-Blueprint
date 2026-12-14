import {chunkText} from "./chunker.mjs";
import {daySaid, sayDue} from "./dates.mjs";

const $ = (selector) => document.querySelector(selector);
const status = $("#status");
const chat = $("#chat");
let ephemeral = [];

function today() {
  const now = new Date();
  const pad = (number) => String(number).padStart(2, "0");
  return [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join("-");
}

async function request(path, body) {
  const response = await fetch("/api/" + path, body === undefined ? {} : {
    method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error), {status: response.status});
  return result;
}

function message(kind, body, temporary) {
  const article = document.createElement("article");
  article.className = "message " + kind;
  const name = document.createElement("strong");
  name.textContent = (kind === "founder" ? "You" : "Coach") + (temporary ? " (off the record)" : "");
  const paragraph = document.createElement("p");
  paragraph.textContent = body;
  article.append(name, paragraph);
  chat.append(article);
}

async function render() {
  const data = await request("workspace");
  $("#login").hidden = true;
  $("#workspace").hidden = $("#logout").hidden = false;
  $("#profile [name=name]").value = data.name;
  $("#profile [name=goal]").value = data.goal;
  const actions = data.entries.filter((item) => item.kind === "action");
  $("#action-progress").textContent = actions.length ? `${actions.filter((item) => item.done).length} of ${actions.length} done` : "";
  for (const [kind, selector] of [["note", "#notes"], ["action", "#actions"]]) {
    const list = $(selector);
    list.replaceChildren();
    for (const entry of data.entries.filter((item) => item.kind === kind)) {
      const row = document.createElement("li");
      if (kind === "action") {
        const check = document.createElement("input");
        check.type = "checkbox";
        check.checked = Boolean(entry.done);
        check.setAttribute("aria-label", "Complete action: " + entry.body);
        check.addEventListener("change", () => attempt(() => changeEntry(entry.id, {done: check.checked})));
        row.append(check);
      }
      const text = document.createElement("span");
      text.textContent = entry.body;
      if (kind === "action" && entry.due_on) {
        const date = document.createElement("time");
        date.dateTime = entry.due_on;
        date.textContent = "Due " + sayDue(today(), entry.due_on);
        text.append(date);
      }
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", "Remove: " + entry.body);
      remove.addEventListener("click", () => attempt(() => changeEntry(entry.id, {remove: true})));
      row.append(text, remove);
      list.append(row);
    }
  }
  chat.replaceChildren();
  for (const entry of data.entries.filter((item) => ["founder", "coach"].includes(item.kind))) {
    message(entry.kind, entry.body, false);
  }
  for (const entry of ephemeral) message(entry.kind, entry.body, true);
  if (!chat.childElementCount) {
    const empty = document.createElement("p");
    empty.textContent = "Ask about an experiment, a decision, or what to do with new evidence.";
    chat.append(empty);
  }
  chat.scrollTop = chat.scrollHeight;
}

async function changeEntry(id, value) {
  await request("entry/" + id, value);
  await render();
}

function showLogin() {
  ephemeral = [];
  chat.replaceChildren();
  $("#workspace").hidden = $("#logout").hidden = true;
  $("#login").hidden = false;
  $("#login-form").reset();
}

async function attempt(action) {
  status.textContent = "";
  try {
    await action();
  } catch (error) {
    if (error.status === 401 && !$("#workspace").hidden) showLogin();
    status.textContent = error.message;
  }
}

function form(id, action) {
  $(id).addEventListener("submit", (event) => {
    event.preventDefault();
    const {currentTarget: element} = event;
    const submit = element.querySelector("button:not([type=button])");
    submit.disabled = true;
    attempt(() => action(Object.fromEntries(new FormData(element)), element))
      .finally(() => { submit.disabled = false; });
  });
}

form("#login-form", async (values, element) => {
  await request("login", values);
  element.reset();
  await render();
});
$("#demo-login").addEventListener("click", () => attempt(async () => {
  await request("login", {email: "founder@example.test", password: "demo-founder-local"});
  await render();
}));
form("#profile", async (values) => { await request("profile", values); await render(); });
for (const endpoint of ["note", "action"]) {
  form("#" + endpoint, async (values, element) => {
    await request(endpoint, values);
    element.reset();
    await render();
  });
}
$("#suggest-date").addEventListener("click", () => {
  const fields = $("#action").elements;
  const suggested = daySaid(fields.body.value, today());
  status.textContent = suggested ? "" : "Mention a date or choose one below.";
  if (suggested) fields.due_on.value = suggested;
});
$("#note-file").addEventListener("change", (event) => attempt(async () => {
  const input = event.currentTarget;
  const file = input.files[0];
  input.value = "";
  if (!file) return;
  if (file.size > 256000) throw new Error("Choose a text file under 256 KB.");
  const {chunks} = chunkText(await file.text(), {targetTokens: 230, maxChunks: 2});
  if (!chunks.length) throw new Error("The file has no text to preview.");
  const first = chunks[0];
  $("#note textarea").value = [first.heading, first.content].filter(Boolean).join("\n\n").slice(0, 1200);
  $("#note textarea").focus();
  status.textContent = "Review the excerpt before saving.";
}));
form("#chat-form", async (values, element) => {
  const isPrivate = values.private === "on";
  const result = await request("chat", {message: values.message, private: isPrivate});
  if (isPrivate) ephemeral.push({kind: "founder", body: values.message}, {kind: "coach", body: result.reply});
  element.elements.message.value = "";
  await render();
});
$("#clear-chat").addEventListener("click", () => {
  if (confirm("Permanently clear this chat history? Your evidence notes and actions will stay.")) {
    attempt(async () => { await request("clear-chat", {}); ephemeral = []; await render(); });
  }
});
$("#logout").addEventListener("click", () => attempt(async () => {
  await request("logout", {});
  showLogin();
}));

attempt(async () => {
  const info = await request("health");
  $("#demo-login").hidden = !info.demo;
  $("#model-label").textContent = info.mode === "offline" ? "Offline demonstration" : "AI-generated advice from a local model";
  try { await render(); } catch (error) {
    if (error.status !== 401) throw error;
    showLogin();
  }
});
