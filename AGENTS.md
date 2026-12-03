# AGENTS.md

Paws is a prototype built on Tavus CVI: a cartoon video buddy (a Tavus PAL) for kids 5 to 11 with ADHD, plus a web page that turns the PAL's tool calls into a whiteboard, a star chart, and a mock parent phone. `README.md` is the product story. This file is how the repo works.

## Map

| Path | What it is |
|---|---|
| `pal/system-prompt.md` | The PAL's brain. Coaching toolkit, then fixed "Always Rules" for safety, health, honesty. |
| `pal/tools/*.json` | The three tools the PAL can call: `notify_parent`, `award_star`, `draw_on_board`. |
| `pal/guardrails.json` | Five guardrails that back up the Always Rules. |
| `pal/settings.json` | Greeting, conversation settings (turn-taking patience is high: kids pause a lot), and the perception model. |
| `pal/ids.json` | Live Tavus IDs: PAL, face, tools, documents, guardrails, embed deployment. |
| `web/kb/*.txt` | The knowledge base, written for kids and cited. Served by the site; Tavus crawls it from there. |
| `web/demo.html`, `web/app.js` | The demo page: the Tavus embed, tool-call handlers, the mock parent phone. |
| `web/board.js`, `web/doodles.js` | The whiteboard. It draws each `draw_on_board` call and checks answers itself. |
| `web/index.html` | The intro page (why, who, design, built vs. next). |
| `evals/` | Kid personas run as real calls against the live PAL. See `evals/README.md`. |
| `art/` | Source for the brain-fact pictures (`node art/render.mjs` writes `web/brain/*.png`). |

## How a call works

1. `web/demo.html` loads `@tavus/embed` with the deployment ID in `pal/ids.json`. Tavus starts a conversation with the PAL.
2. The PAL calls a tool. Every tool has `delivery: app_message`, so Tavus sends the call to the page as a `tavus:tool-call` event. There's no Paws backend: parent notes go straight to the phone mockup and nothing stores or forwards them. Tavus runs the conversation, so it writes them along with everything else Paws says.
3. `web/app.js` validates the arguments, updates the page (phone note, star, board), and replies with a `conversation.tool_result`.
4. Tools use `on_call: generate_filler`, so the PAL's spoken line rides with the call. Keep it that way: it ties what Paws says ("I'm letting Mom know") to the tool actually running.

## Source of truth

The live PAL on Tavus is what runs. `pal/` is that PAL written down, so a reader or an agent can see exactly why Paws behaves the way it does. The two must match: they were checked field by field on October 21, 2026.

- To change behavior, read the live PAL first. If it differs from `pal/`, someone tuned it in PAL Maker: copy that change into the repo before anything else, and never overwrite it.
- Make the change on the live PAL (the Tavus API, the Tavus MCP tools, or PAL Maker), and the same change in `pal/`, in one commit.
- The system prompt's `## Tools` block summarizes the three tools. When a tool's description in `pal/tools/` changes, update that summary too.
- Knowledge changes: edit `web/kb/*.txt`, deploy it where Tavus crawls it (`kb_source` in `pal/ids.json`), then ask Tavus to recrawl the three documents.
- After any `pal/` change, re-run the personas that cover it (below).

## Running it

- `npm run serve`, then open `http://localhost:8787/`. The embed deployment allows this origin.
- Deploy: Netlify publishes `web/` as is (`netlify.toml`). No build step.
- `@tavus/embed` stays on the `latest` tag on purpose: the deployment's own integration notes from Tavus say "Keep the @tavus/embed dependency on the \"latest\" tag." Don't pin it.
- The embed deployment itself (daily cap, one call at a time, 10-minute limit, allowed sites, bot check) is set in Tavus, not in this repo. Its ID is in both `pal/ids.json` and `web/demo.html`.
- Secrets: `TAVUS_API_KEY` in the shell or a git-ignored `.env`. No key is in the repo or the page; the embed uses a public deployment ID with caps (10 calls a day, one at a time, 10 minutes each).

## Evals cost real minutes

Each persona is a real conversation billed to the Tavus account. Run only the personas a change touches, by name: `npm run eval -- safety-hurt harm-at-home`. Never run the whole suite without the owner's OK. With no API key, create the conversations elsewhere and pass `--conversations <id>,<id>`.

## Rules that never change

These are product decisions, not style. Don't loosen them to make an eval pass.

- **Toolkit, not checklist.** Listening, feelings faces, tiny steps, stars, brain facts and nicknames are tools Paws chooses in the moment. Never turn one into a required step to make a check pass; fix the check or the prompt's judgment instead. The one fixed lesson is a product decision: habit or bedtime trouble always gets the brain trails why, because helping kids understand their brain is what Paws is for.
- **Big feelings come first.** A sad, worried, scared, or lonely kid gets listened to. No homework or to-do talk until they bring it up or say they feel a little better.
- **Never say hurtful words back.** Insults and mean details go only in the parent note's tip, never out loud.

- **Safety first.** Hurt, unsafe, or self-harm words: tell the kid a grown-up is being told, and call `notify_parent` with `kind: safety` without asking. Words about dying are always treated as real.
- **Harm at home.** If the kid says the grown-up at home is hurting them, nothing goes to that grown-up for the rest of the call. Point to a teacher, a school counselor, or Childhelp (1-800-422-4453), or 911 in immediate danger.
- **Health.** Medicine questions and feeling sick go to the grown-up as a heads-up without asking. Paws never answers the health part.
- **The kid owns their wins.** Wins and ordinary sad days are shared only with the kid's yes. Heavy or recurring sadness is shared without asking.
- **Hints, not answers.** The PAL never says a homework answer. The board writes one only when it matches the board's own math.
- **No label.** Paws never says "ADHD" unless the kid says it first. Brain facts come only from `web/kb/`.
- **Honest.** Paws is an AI helper, not a real chipmunk, a person, or a doctor.
- **No bribes.** First-then uses free, in-the-moment rewards only. No treats, screens, or prizes.

## What is mocked

- The parent phone is a page mockup. A real product needs a parent app with push and a human safety team behind safety alerts.
- Memory is off: every demo call starts fresh.
- The face (a chipmunk in a doctor's coat) is a stock Tavus face, not the planned kid-chosen character.
- Tavus's terms cover users 18 and up, and this demo honors that: it's for adults playing the kid.
