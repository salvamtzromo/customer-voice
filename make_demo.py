"""Makes the online demo in the docs folder, from the app that is running on this computer.

It saves a copy of the made-up data, so the online version never touches
the database, Claude, n8n or Salesforce.

Use:  python3 make_demo.py
"""
import json
import shutil
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

APP = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8010"
DOCS = Path("docs")


def ask(path, to_send=None):
    request = urllib.request.Request(APP + path, headers={"Content-Type": "application/json"},
                                     data=json.dumps(to_send).encode() if to_send else None)
    with urllib.request.urlopen(request, timeout=120) as answer:
        return json.load(answer)


# ---------- 1. A copy of the data ----------
data = {name: ask("/api/" + name) for name in ("topics", "money", "inbox", "problems", "customers", "tasks")}
data["saved_at"] = datetime.now(timezone.utc).isoformat()
data["comments"] = {t["topic"]: ask("/api/comments?topic=" + quote(t["topic"])) for t in data["topics"]["topics"]}
data["to_save"] = {p["problem_id"]: ask(f"/api/problems/{p['problem_id']}/customers") for p in data["money"]}

for item in data["inbox"]:
    # What Claude chose first. If a person corrected it, we only know that it was different
    now = [p["problem_id"] for p in item["problems"]]
    item["claude_choice"] = now if item["claude_right"] or not item["checked"] else []
    for message in item["messages"]:
        message["case_id"] = "example" if message["case_id"] else None  # no real Salesforce ids

first = data["topics"]["fix_first"]["topic"]

# The complaint that arrives when you press the button: one Claude got right that still has all its drafts
ready = [i for i in data["inbox"][1:] if i["status"] == "new" and i["claude_choice"] and i["messages"]
         and all(m["status"] == "draft" for m in i["messages"])]
ready.sort(key=lambda i: i["problems"][0]["topic"] != first)  # about the topic to fix first, if there is one
data["arrives"] = ready[0]["comment_id"] if ready else None

# One draft written by Claude. It's saved, so running this again doesn't pay for it twice
old = DOCS / "data.json"
data["drafts"] = json.loads(old.read_text(encoding="utf-8")).get("drafts", {}) if old.exists() else {}
if first not in data["drafts"]:
    print("Claude is writing one draft, about 3 cents")
    try:
        data["drafts"][first] = ask("/api/draft", {"topic": first})
    except (urllib.error.URLError, TimeoutError):
        print("Claude didn't write it. The demo will not show that part")

# ---------- 2. The same pages, ready to work without the app ----------
CHANGES = {
    "page.html": [
        ('{ name: "Write a task", panel: taskBox }', '...(saved.drafts[topic.topic] ? [{ name: "Write a task", panel: taskBox }] : [])'),
    ],
    "inbox.html": [
        ('link.href = "/case/" + m.case_id;', 'link.href = "images/salesforce-case.png";'),
        ('"See the case in Salesforce"', '"See an example of the case in Salesforce"'),
        ("In this demo, every email goes to Salvador's inbox.", "This is the online demo, so nothing was really sent."),
        ("Saving. If the problem changed, Claude writes the drafts again.", "Saving. In the real app, Claude would write the drafts again."),
    ],
}
BOTH = [
    ('<span class="demo">Demo with made-up data</span>',
     '<span class="demo by">Made-up data, nothing is sent. Built by <a href="https://github.com/salvamtzromo/customer-voice">Salvador Martinez Romo</a></span>'),
    ('<script src="/static/common.js"></script>', '<script src="static/common.js"></script>\n<script src="static/demo.js"></script>'),
    ('href="/static/style.css"', 'href="static/style.css"'),
    ('href="/inbox"', 'href="inbox.html"'),
    ('href="/"', 'href="./"'),
]
pages = {}
for name, changes in CHANGES.items():
    text = Path(name).read_text(encoding="utf-8")
    for before, after in changes + BOTH:
        assert text.count(before) == 1, f"Could not find this in {name}: {before}"
        text = text.replace(before, after)
    pages["index.html" if name == "page.html" else name] = text

(DOCS / "static").mkdir(parents=True, exist_ok=True)
(DOCS / "images").mkdir(exist_ok=True)
for name, text in pages.items():
    (DOCS / name).write_text(text, encoding="utf-8")
for name in ("style.css", "common.js", "demo.js"):
    shutil.copyfile(Path("static") / name, DOCS / "static" / name)
shutil.copyfile("images/salesforce-case.png", DOCS / "images" / "salesforce-case.png")
(DOCS / "data.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")

print("Demo ready in the docs folder:", len(data["inbox"]), "complaints,", len(data["money"]), "problems")
print("Complaint that arrives:", ready[0]["business_name"] if ready else "none")
print("Draft of a task:", ", ".join(data["drafts"]) or "none")
