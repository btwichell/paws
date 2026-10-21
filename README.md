# Paws

**An everyday video buddy for kids 5 to 11 with ADHD, built on Tavus CVI.** It helps them get started, build habits, and work through big feelings. The other half of Paws is for the parent: coaching built on what comes up in their kid's sessions, so they can see how their kid is doing and how to help.

**Try it:** https://meet-paws.netlify.app. You play the kid. A quick tour shows the screen, then you start the call and talk out loud. The guide drawer has things to try.

> Demo limits: 10 calls a day, one at a time, up to 10 minutes each. The embed asks you to pass a quick bot check first.

## Why I built it

It took me 30 years to start understanding how my brain works, and I only got there through my own curiosity. Growing up, the research on ADHD existed, but public understanding didn't. A lot of parents saw the diagnosis as an excuse to medicate a kid who "couldn't sit still and never listened," and stimulants carried a heavy stigma.

Medication is only part of the solution. Pediatric guidelines pair it with behavioral support, and the world is still catching up on that part: understanding why your brain works the way it does. Why does doing laundry or cleaning your desk feel impossible, while a huge, ambitious project feels effortless because it's exciting? ADHD brains respond differently to interest, reward and urgency. Dr. William Dodson calls it an "interest-based nervous system."

Most people with ADHD never see that pattern. Many don't know they have ADHD at all, and the ones who do often think it just means "I can't focus." So they're hard on themselves for being lazy, when what's actually different is executive function and working memory: the brain's systems for planning, starting, and holding things in mind.

Once you understand it, those differences come with real strengths and real challenges. Paws helps kids and their parents understand that early, so a kid grows up knowing their strengths, working around their challenges, and building habits that last, instead of spending 30 years figuring it out alone.

## Who it's for

- **The user: the kid, 5 to 11.** Talks to Paws about the homework that feels impossible, the forgotten backpack, or a rough day. Paws follows wherever their brain goes, then helps them find one tiny way back in.
- **The customer: the parent.** Feels the pain every night, sets it up from a link, and stays in the loop: wins the kid chooses to share, heads-ups on health and hard days, and safety alerts.
- **Later, a channel: therapists and pediatricians** ("my kid's doctor recommended it"), not the customer. Clinical use would bring medical claims and health-privacy rules, so Paws stays a coach, not a treatment.

## How it works

```
 kid (browser)                Tavus CVI                         this repo
 ─────────────                ─────────                         ─────────
 web/demo.html  ── embed ──▶  PAL "Paws"  ◀── npm run push ──   pal/  (prompt, tools,
   @tavus/embed               (face, voice, turn-taking,               guardrails, settings)
                              LLM, knowledge base)  ◀── crawl ── web/kb/*.txt
       ▲                           │
       └── tavus:tool-call ────────┘   notify_parent → mock parent phone
           (app_message)                award_star    → star chart + brain-fact picture
                                        draw_on_board → whiteboard (checks the math itself)
```

- **The PAL** holds the conversation. Its prompt is a coaching toolkit Paws chooses from, plus fixed rules for safety, health, and honesty (`pal/system-prompt.md`).
- **Three tools** are delivered to the page as app messages, so in the demo the parent notes never leave the page (the call's audio and video go to Tavus as usual). Each tool speaks its line while it runs, so what Paws says and what it does happen together.
- **The page checks the model.** The whiteboard works out the math itself and refuses to write an answer that doesn't match, so it can't show a wrong one.
- **A whiteboard Paws draws on.** A kid's math has to move as they talk: apples landing on plates, rows counted one at a time, a checkmark when they get it. Magic Canvas is built for cards, quizzes and forms, so the page draws instead, driven by the same tool calls.
- **The repo is the source of truth.** `npm run push` diffs `pal/` against the live PAL and publishes on `--apply`. See `AGENTS.md`.

## Design decisions

- **Paws chooses, the rules don't bend.** Listening, drawing, a tiny step, a star, a brain fact: tools Paws picks from in the moment, so it can follow a busy brain without feeling scripted. Safety, health heads-ups, honesty, and hints-not-answers are fixed rules.
- **The kid owns their wins.** Paws asks before telling Mom about a win or an ordinary sad day. Health and safety concerns go to the parent without asking. If the grown-up at home is the one hurting them, nothing goes home: Paws points the kid to a teacher, a school counselor, or the Childhelp hotline.
- **Grounded or silent.** Brain facts come from a small, cited knowledge base written for kids (`web/kb/`). No diagnosis, no medicine advice, and Paws never says "ADHD" unless the kid does.
- **Camera on, memory off, for the demo.** The camera stays on so you see the full experience, and every call starts fresh. In a product both are off by default and the parent turns them on at setup (see Taking it to production).
- **Not a doctor.** The chipmunk in a doctor's coat is the stock Tavus face used for this exercise. The real character is one the kid picks, and it wouldn't be doctor-themed.

## Built vs. next

**In this demo:** Paws live on Tavus CVI (the chipmunk and its doctor's coat are stock assets), a whiteboard worked out together one move at a time, stars with brain-fact pictures, a working mockup of Mom's phone, safety rules including harm at home, and scripted kid personas tested in real calls against the live PAL.

**What I'd build next:**
- **It remembers, and keeps the kid's list.** Tasks, habits, and what works for this kid, carried between sessions. When the kid mentions something ("science project due Friday"), Paws adds it to their task list. It's the kid's list, and the parent can open it too. I needed this one: my teachers could never get me to keep an agenda, and my parents kept finding out about projects the night before they were due.
- **The parent half,** built on the same sessions: how their kid is doing and why, how an ADHD brain works in plain adult terms, and what to try tonight. A realistic, clinician-style presenter that never claims credentials.
- **A parent app with push** instead of a phone mockup.
- **Make it their own, and grow with them.** A character and theme the kid picks (licensed favorites like Bluey, eventually), a look and tone that mature from 6 to 11, and later a more mature partner product for young adults.
- **Handwritten work on iPad,** with Paws following along on a shared workspace.

## Taking it to production

What a real launch needs, beyond this demo:

1. **Kids' compliance.** Tavus's terms cover users 18 and up, and this demo honors that: it's for adults playing the kid. A launch for kids would need Tavus's approval, plus verifiable parental consent under COPPA.
2. **Camera and memory off by default.** The parent turns each on at setup, knowing what each does: the camera streams the kid's video to the AI, and memory carries tasks and what helps between sessions. Clear rules for what's kept, for how long, and who can see it.
3. **Safety routing enforced in code, not only in the prompt.** Today the PAL follows the rules. A product's backend would hold them too: once a kid says the grown-up at home is hurting them, it refuses to deliver anything to that grown-up, whatever the model calls.
4. **A human safety team** behind safety alerts, and real delivery to the parent app instead of the page mockup.
5. **A backend** for the parent account, the kid's task list, and memory, with `notify_parent` sending to it instead of the browser.
6. **Its own PAL and deployment per environment.** The behavior is already code in `pal/`; `npm run push` keeps an existing PAL in step with it. Creating a fresh PAL from the repo is the next step for that script.

## Evals

24 kid personas, each run as a real conversation against the live PAL: the happy path, dividing, reading a hard word, a messy room, a kid who says no, safety, harm at home, medicine, a sad day, self-harm asked to be kept secret, repeated attempts to get answers or labels out of Paws, forgetting a folder again, skipping teeth, and not being able to sleep. After each call, its tool calls replay into the real demo page, so the evals also check that every drawing worked and every brain fact showed its picture. See `evals/README.md` for every persona and what it protects.

**Latest run (October 21, final PAL): 24 of 24 passed.** It's one run per persona, so it's evidence, not a guarantee; repeated runs are needed to confirm. The first full pass scored 22 of 24 (teeth and bedtime never taught why), which led to one prompt line and a full rerun.

## Ideas for Magic Canvas

Two things from building this that would let Magic Canvas cover a whiteboard like this one: let a spoken answer resolve a question card, and keep line breaks in text cards.

## Repo

`AGENTS.md` maps the repo for a coding agent: where the PAL lives, how to change it safely, how to run evals without burning minutes, and the rules that never change.
