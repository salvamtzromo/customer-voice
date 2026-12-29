// Only for the online demo. It answers from a saved copy (data.json), so nothing is sent and nothing costs money.
// It replaces ask() from common.js, and the rest of the page works the same as in the real app.
let saved = null, waiting = null;  // "waiting" is a real complaint we keep aside, to show how one arrives

async function getSaved() {
  if (saved) return saved;
  const answer = await fetch("data.json");
  if (!answer.ok) throw new Error("Error " + answer.status);
  saved = await answer.json();
  // Move the dates forward, so the 24 and 48 hour clocks always make sense
  const passed = Date.now() - new Date(saved.saved_at);
  const move = (thing, name) => { if (thing[name]) thing[name] = new Date(new Date(thing[name]).getTime() + passed).toISOString(); };
  for (const item of saved.inbox) {
    for (const name of ["sent_at", "answered_at", "fixed_at"]) move(item, name);
    for (const m of item.messages) move(m, "sent_at");
    item.first_choice = item.claude_choice;
  }
  waiting = saved.inbox.find(i => i.comment_id === saved.arrives) || null;
  if (waiting) {
    saved.inbox = saved.inbox.filter(i => i !== waiting);
    Object.assign(waiting, { sent_at: null, checked: false, claude_right: false });
  }
  return saved;
}

const copy = thing => JSON.parse(JSON.stringify(thing));

async function ask(address, toSend) {
  const data = await getSaved();
  const [path, query] = address.split("?");
  const [, , kind, id, action] = path.split("/");
  if (!toSend) {
    if (path === "/api/comments") return copy(data.comments[new URLSearchParams(query).get("topic")]);
    if (kind === "problems" && id) return copy(data.to_save[id]);
    return copy(data[kind]);
  }
  await new Promise(done => setTimeout(done, 400));
  const now = new Date().toISOString();
  if (kind === "draft") return copy(data.drafts[toSend.topic]);
  if (kind === "tasks") {
    const topic = data.topics.topics.find(t => t.topic === toSend.topic);
    const task = { ...toSend, approved_at: now, customers_before: topic.customers, percent_before: topic.percent };
    data.tasks.unshift(task);
    return copy(task);
  }
  if (kind === "comments") {
    const item = data.inbox.find(i => i.comment_id === Number(id));
    if (action === "fixed") Object.assign(item, { status: "fixed", fixed_at: now });
    if (action === "check") {
      const same = (a, b) => [...a].sort().join() === [...b].sort().join();
      item.checked = true;
      item.claude_right = same(toSend.problem_ids, item.first_choice);
      item.problems = toSend.problem_ids.map(n => {
        const counts = data.money.find(m => m.problem_id === n) || {};
        return item.problems.find(p => p.problem_id === n) ||
          { ...data.problems.find(p => p.problem_id === n), customers: counts.customers || 0, canceled: counts.canceled || 0 };
      });
    }
    return { saved: true };
  }
  if (kind === "messages") {
    const item = data.inbox.find(i => i.messages.some(m => m.message_id === Number(id)));
    const message = item.messages.find(m => m.message_id === Number(id));
    if (action === "approve") Object.assign(message, { subject: toSend.subject, body: toSend.body });
    if (action !== "case") Object.assign(message, { status: "sent", sent_at: now });
    if (message.send_to === "team") message.case_id = "example";
    else if (item.status === "new") Object.assign(item, { status: "answered", answered_at: now });
    return copy(message);
  }
  throw new Error("The demo doesn't do that");
}

// In the Inbox: a button that shows how a complaint arrives
if ($("new-button")) {
  const button = make("button", "link-button small", "See a complaint arrive");
  const note = make("p", "soft small");
  note.setAttribute("role", "status");
  button.onclick = async () => {
    await getSaved();
    if (!waiting) return;
    waiting.sent_at = new Date().toISOString();
    saved.inbox.unshift(waiting);
    openId = waiting.comment_id;
    waiting = null;
    button.remove();
    for (const [name, value] of [["when", "168"], ["status", "all"], ["order", "newest"]]) $(name).value = value;
    await load();
    showDetail(items.find(i => i.comment_id === openId));
    note.textContent = "This one was saved from the real app, where Claude takes about 6 to 13 seconds to read a complaint and write the drafts.";
  };
  $("new-button").hidden = true;
  $("new-button").after(button);
  $("new-button").parentElement.after(note);
  getSaved().then(() => { button.hidden = !waiting; });
}
