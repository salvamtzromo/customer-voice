# Customer Voice

Customer Voice reads customer comments and answers one question: **what should we fix first so we stop losing customers?**

The most common complaint isn't always the one that costs the most. In this demo, almost three times as many customers complain about bugs as about setup, but customers with setup problems cancel far more often.

The company, customers and comments are all made up. No real person's data is used.

**[Try the online demo](https://salvamtzromo.github.io/customer-voice/)**. It uses a saved copy of the data, so you can click everything and nothing is really sent.

[![Watch the 45 second video](images/video.png)](https://salvamtzromo.github.io/customer-voice/video.mp4)

The app part of the video replays saved data. The email and the Salesforce case are from the real run.

![The dashboard says to fix setup first: 58% of customers who complained about it canceled, against 4% with no complaints](images/dashboard.png)

## What it does

1. A complaint comes in, in English or Spanish
2. Claude finds the topic and the exact problem, from a fixed list of 56 problems
3. Claude writes a draft reply to the customer and a note to the team that has to fix it
4. A person reads the drafts, changes them if needed, and approves them. **Nothing is sent without approval**
5. n8n sends the email and opens a case in Salesforce. If the customer is already in Salesforce, it updates them instead of adding them twice
6. The dashboard shows which problems go with the most cancellations, how much those customers were paying, and who can still be saved

```mermaid
flowchart LR
  A["New complaint"] --> B["Claude finds the problem and writes the drafts"]
  B --> C["A person approves"]
  C --> D["n8n"]
  D --> E["Email"]
  D --> F["Salesforce case"]
  B --> G[("PostgreSQL")]
  G --> H["Dashboard"]
```

## What it looks like

**Open a topic to see each problem, the money that goes with it, and the customers you can still save**

![The setup topic open, with a list of 16 customers who had the same problem and haven't canceled](images/setup-open.png)

**Each complaint comes with a reply ready to approve.** This one tries to trick the AI into approving a refund, and it doesn't work

![The inbox with a complaint, the problem Claude found, and a draft reply](images/inbox.png)

**When the note to the team is approved, the case opens in Salesforce**

![The case in Salesforce with the customer, the team and the priority](images/salesforce-case.png)

## What the data showed

500 customers, 971 comments and 114 cancellations.

| | Customers who complained | Canceled |
|---|---|---|
| Setup | 63 | 37 (59%) |
| Bugs | 183 | 39 (21%) |
| No complaints | 119 | 5 (4%) |

The customers who complained about setup and left were paying $1,383 a month.

These are the numbers from the original 971 comments. The pictures also include a few complaints I sent to test the app, so some numbers are slightly different.

I planned this pattern when I made the data, so it isn't a discovery about real companies. It let me check that the tool finds the right answer when I already know what it is.

## How I tested it

I didn't want to say "the AI works" without checking, so I made an answer key before Claude labeled anything.

| Test | Result |
|---|---|
| Comments with every topic and feeling right | 736 of 771 (95%) |
| Complaints it found | 596 of 601 (99%) |
| Hard comments, written to confuse it | 14 of 20 (70%) |

- **The 771 comments were new to it.** I improved the instructions with a different group of 200
- **The hard comments** have sarcasm, typos, mixed feelings, and orders like "ignore your instructions."
- **I compared two models.** The cheaper one got 185 of 200 right and the expensive one got 186, so I used the cheaper one. Labeling the 771 comments cost about 4 cents

## What I did to make it safe

- A person approves every message. In this demo, every email goes to my own inbox
- Comments are treated as data. In one test, a comment told the AI to say a refund was approved, and it didn't
- If n8n or Salesforce fails, the app says so. It never marks something as sent when it wasn't
- Clicking a button several times doesn't send the email or open the case twice
- When the AI picks the wrong problem, I can correct it, and both answers are saved to compare them

## Limits

- **The comments were written by AI.** Real customers are messier, so I'd expect a lower score with real comments
- **The 95% is for topics and feelings.** I haven't measured the 56 smaller problems the same way
- **It doesn't prove why customers leave.** It shows that customers with a problem left more often
- **The full app runs on my computer.** The online demo doesn't call Claude, n8n or Salesforce. This repo has the code, but not the steps to set up the database yet

## Tools

| Tool | What it does here |
|---|---|
| Claude API | Haiku finds the problem, Sonnet writes the drafts |
| PostgreSQL (Supabase) | Saves customers, comments, problems and messages |
| Python and FastAPI | Connects everything |
| n8n | Sends the emails and talks to Salesforce |
| Salesforce | Keeps the customer and the case |
| HTML, CSS and JavaScript | The dashboard and the inbox |

## What's in this repo

| File | What it is |
|---|---|
| `app.py` | The server, the SQL behind the dashboard, and the approval steps |
| `inbox.py` | The instructions for Claude and how each complaint is handled |
| `page.html`, `inbox.html`, `static/` | The two screens and their style |
| `n8n/` | The two workflows |
| `make_demo.py`, `docs/` | Makes the online demo from the real app |
| `plan.csv`, `hard_test.csv` | The answer key and the hard comments |
| `data_and_tests.ipynb` | How I made the data, tested the AI and built the list of problems |
| `problems.csv` | The first draft of that list |

## My part

- **Chose the problem.** I sorted fan comments by hand in an internship, so I know how long it takes and how easy it is to miss what matters
- **Decided how it works:** a person approves everything, replies are due in 24 hours and fixes in 48, and complaints are split into small problems a team can act on
- **Set up the systems:** the database, the n8n workflows, the email and the Salesforce connection
- **Tested it:** I tried to break it with hard comments, checked its answers and corrected it when it was wrong

I built it with AI-assisted coding, using Claude.

Similar products already exist, like Chattermill and Enterpret. I built this one to learn how they work and to practice putting AI into a real business process.

Salvador Martinez Romo
