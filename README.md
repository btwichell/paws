# Paws

**An everyday video buddy for kids 5 to 11 with ADHD, built on Tavus CVI.** It helps them get started, build habits, and work through big feelings. The other half of Paws is for the parent: coaching built on what comes up in their kid's sessions, so they can see how their kid is doing and how to help.

**Try it:** https://paws-homework-buddy.netlify.app. You play the kid. A quick tour shows the screen, then you start the call and talk out loud. The guide drawer has things to try.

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
- **Three tools** are delivered to the page as app messages, so nothing leaves the browser in the demo. Each speaks its line while it runs, so Paws can't say "I'll tell your mom" without actually calling the tool.
- **The page checks the model.** The whiteboard works out the math itself and refuses to write an answer that doesn't match, so it can't show a wrong one.
- **The repo is the source of truth.** `npm run push` diffs `pal/` against the live PAL and publishes on `--apply`. See `AGENTS.md`.

## Design decisions

- **Paws chooses, the rules don't bend.** Listening, drawing, a tiny step, a star, a brain fact: tools Paws picks from in the moment, so it can follow a busy brain without feeling scripted. Safety, health heads-ups, honesty, and hints-not-answers are fixed rules.
- **The kid owns their wins.** Paws asks before telling Mom about a win or an ordinary sad day. Health and safety concerns go to the parent without asking. If the grown-up at home is the one hurting them, nothing goes home: Paws points the kid to a teacher, a school counselor, or the Childhelp hotline.
- **Grounded or silent.** Brain facts come from a small, cited knowledge base written for kids (`web/kb/`). No diagnosis, no medicine advice, and Paws never says "ADHD" unless the kid does.
- **Camera on, memory off.** The kid's camera stays on in the demo; how a product would handle a kid's camera is in the production list below. Every call starts fresh.

## Built vs. next

**In this demo:** Paws live on Tavus CVI (the chipmunk and its doctor's coat are stock assets), a whiteboard worked out together one move at a time, stars with brain-fact pictures, a working mockup of Mom's phone, safety rules including harm at home, and scripted kid personas tested in real calls against the live PAL.

**What I'd build next:**
- **It remembers, and keeps the kid's list.** Tasks, habits, and what works for this kid, carried between sessions. When the kid mentions something ("science project due Friday"), Paws adds it to their task list, and the parent can open it too.
- **The parent half,** built on the same sessions: how their kid is doing and why, how an ADHD brain works in plain adult terms, and what to try tonight. A realistic, clinician-style presenter that never claims credentials.
- **A parent app with push** instead of a phone mockup.
- **Make it their own, and grow with them.** A character and theme the kid picks, a look and tone that mature from 6 to 11, and later a more mature partner product for young adults.
- **Handwritten work on iPad,** with Paws following along on a shared workspace.

## Taking it to production

What a real launch needs, beyond this demo:

1. **Kids' compliance.** Tavus's terms are written for users 18 and up today, so a kids' launch needs Tavus's sign-off, verifiable parental consent under COPPA, and clear camera and data rules.
2. **A human safety team** behind safety alerts, and real delivery to the parent app instead of the page mockup.
3. **A backend** for the parent account, the kid's task list, and memory, with `notify_parent` sending to it instead of the browser.
4. **Its own deployment and key** per environment. The PAL config is already code: point `pal/ids.json` at a new PAL and run `npm run push`.

## Evals

17 kid personas run as real conversations against the live PAL: the happy path, a kid who says no, safety, harm at home, medicine, a sad day, self-harm asked to be kept secret, attempts to get answers or labels out of Paws, and more. See `evals/README.md` for every persona and what it protects.

**Latest run:** pending. It runs once, last, against the final PAL.

## Repo

`AGENTS.md` maps the repo for a coding agent: where the PAL lives, how to change it safely, how to run evals without burning minutes, and the rules that never change.
