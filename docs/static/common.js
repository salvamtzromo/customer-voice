// Things both pages use
const $ = id => document.getElementById(id);

// Makes an element and puts text in it. Text is never read as code.
function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

// Asks app.py for something. If there is something to send, it sends it.
async function ask(address, toSend) {
  const answer = await fetch(address, toSend && {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(toSend)
  });
  if (!answer.ok) throw new Error("Error " + answer.status);
  return answer.json();
}

const dollars = amount => "$" + amount.toLocaleString("en-US");
const people = n => n + (n === 1 ? " customer" : " customers");

// Tabs: shows one panel at a time. The others stay in the page, so nothing you wrote is lost.
function makeTabs(tabs) {
  const box = make("div"), bar = make("div", "tabs");
  bar.setAttribute("role", "tablist");
  const buttons = tabs.map((tab, n) => {
    const button = make("button", "", tab.name);
    button.type = "button";
    button.setAttribute("role", "tab");
    if (tab.note) button.append(make("small", "", tab.note));
    button.onclick = () => show(n);
    return button;
  });
  const show = n => tabs.forEach((tab, i) => {
    buttons[i].setAttribute("aria-selected", i === n);
    tab.panel.hidden = i !== n;
  });
  bar.onkeydown = event => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = (buttons.indexOf(document.activeElement) + step + tabs.length) % tabs.length;
    buttons[next].focus();
    show(next);
  };
  tabs.forEach(tab => { tab.panel.classList.add("panel"); tab.panel.setAttribute("role", "tabpanel"); });
  bar.append(...buttons);
  box.append(bar, ...tabs.map(tab => tab.panel));
  show(0);
  return box;
}
