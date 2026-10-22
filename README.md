# Paws

**An everyday buddy for kids with ADHD.** Tavus CVI take-home by Bennett Twichell.

### Flexible enough to follow a busy brain. Steady enough to keep it on track.

I built Paws, an everyday video buddy for kids 5 to 11 with ADHD. It helps them get started, build habits, and work through big feelings. The other half of Paws is for the parent: coaching built on what comes up in their kid's sessions, so they can see how their kid is doing and how to help.

**Start here: https://meet-paws.netlify.app.** The site tells this story with pictures, then you try it. You play the kid: take the quick tour, start the call, and talk out loud.

![The Paws demo: Paws on video, a whiteboard sharing 6 apples onto 2 plates with the answer checked, a star chart, and Mom's phone showing the win.](web/intro/hero.png)

*One moment from the demo. Share the apples. Check the math. Celebrate with Mom, if the kid wants to. The phone is a working mockup.*

**Things to say once the call starts** (the Guide tab on the demo has more):
- "I don't want to do my math. It's so boring."
- "I don't get 6 times 4. Can you show me?"
- "Why do I always forget my backpack?"
- "I don't feel like doing anything. I'm sad."

> Demo limits: 10 calls a day, one at a time, up to 10 minutes each. The embed asks you to pass a quick bot check first.

This README tells the same story as the site, then goes [under the hood](#under-the-hood): how Paws works, how it's tested, what isn't proven yet, and what production would take.

## Why I built it

**It took me 30 years to start understanding how my brain works,** and I only got there through my own curiosity. Growing up, the research on ADHD existed, but public understanding didn't. A lot of parents saw the diagnosis as an excuse to medicate a kid who "couldn't sit still and never listened," and stimulants carried a heavy stigma.

**Medication is only part of the solution.** Pediatric guidelines pair it with behavioral support, and the world is still catching up on that part: understanding why your brain works the way it does. Why does doing laundry or cleaning your desk feel impossible, while a huge, ambitious project feels effortless because it's exciting? ADHD brains respond differently to interest, reward and urgency. Dr. William Dodson calls it an **"interest-based nervous system."**

Most people with ADHD never see that pattern. Many don't know they have ADHD at all, and the ones who do often think it just means "I can't focus." So they're hard on themselves for being lazy, when what's actually different is **executive function and working memory**: the brain's systems for planning, starting, and holding things in mind.

Once you understand it, those differences come with real strengths and real challenges. Paws helps kids and their parents understand that early, **so a kid grows up knowing their strengths, working around their challenges, and building habits that last,** instead of spending 30 years figuring it out alone.

**Why a video buddy, not another app:** kids this age connect through faces, voices, color, and play. A buddy that looks at them, talks back, and draws with them gives a busy brain more ways to tune in than a checklist ever could, and plenty of kids this age can't lean on reading yet anyway.

## Who it's for

- **The user: kids ages 5 to 11.** Talks to Paws about the homework that feels impossible, the forgotten backpack, or a rough day. Paws follows wherever their brain goes, then helps them find one tiny way back in. Sometimes that means just talking.
- **The customer: the parent.** Feels the pain every night and wants to understand what's hard for their kid. Sets it up from a link and stays in the loop: wins the kid chooses to share, heads-ups on health and hard days, and safety alerts.

Parents buy it and set it up. Later, therapists and pediatricians become a channel ("my kid's doctor recommended it"), not the customer. Clinical use would bring medical claims and health-privacy rules, so Paws stays a coach, not a treatment.

Paws is the product, and Tavus is the platform under it. The company that builds Paws, whether a startup, a kids' ADHD app, a mental health app, or a pediatric behavioral health provider, owns the parent relationship, the safety team, and compliance, and runs every session on Tavus CVI.

## The other half: Paws for the parent

*Planned, not in this demo.*

The kid side is only half the product. The other half is for the parent, and it drops the kid talk entirely. Paws shows up as a realistic, professional presenter in a clinician-style role and walks the parent through:

- **How their kid is doing, and why.** Patterns across days: what's getting easier, where they get stuck, and what seems to help.
- **How an ADHD brain works,** in plain adult terms: executive function, working memory, and why interest and urgency change everything.
- **What to try tonight.** Practical coaching drawn from the evidence behind parent training programs.

It looks and sounds like a professional, but it's a coach, not a doctor. It never claims credentials, never diagnoses or talks medication, and points to the family's own doctor for anything medical.

## How it's designed

- **Paws chooses, the rules don't bend.** Coaching moves are a toolkit Paws picks from in the moment: listening, drawing, a tiny step, a star, a brain fact. Safety, health heads-ups, honesty, and hints-not-answers are fixed rules.
- **The page checks the model.** The whiteboard does its own math from the numbers Paws gives it and refuses to write an answer that doesn't match. Getting the kid's numbers right, and waiting for them to say it first, still depend on the model.
- **The kid owns their wins.** Paws asks before telling Mom about a win or an ordinary sad day. Health and safety concerns go to the parent without asking. If the grown-up at home is the one hurting them, nothing goes home: Paws points the kid to a teacher, a school counselor, or the Childhelp hotline.
- **Grounded or silent.** Brain facts come from a small, cited knowledge base written for kids. No diagnosis, no medicine advice, and anything outside the knowledge base goes to a grown-up.

## What's built. What's next.

**In this demo:**
- Paws live on Tavus CVI. The cartoon character and its doctor's coat are stock assets for this demo.
- A whiteboard Paws draws on: feelings, tiny steps, and math worked out together one move at a time.
- Stars for effort, paired with illustrations when Paws shares a brain fact.
- Mom's phone, a working mockup: wins, heads-ups, and safety alerts as they happen.
- Safety rules, including what to do when the grown-up at home is the problem.
- A cited knowledge base, plus scripted kid personas that test the rules in real calls against the live PAL.

**What I'd build next:**
- **It remembers, and keeps the kid's list.** Tasks, habits, and what works for this kid, carried from one session to the next. When the kid mentions something ("science project due Friday"), Paws adds it to their task list. It's the kid's list, and the parent can open it too, so they can help them stay on top of it. I needed this one: my teachers could never get me to keep an agenda, and my parents kept finding out about projects the night before they were due.
- **The parent half,** built on the same sessions the kid has with Paws.
- **A parent app with push** instead of a phone mockup.
- **Make it their own, and grow with them.** Kids pick their buddy's character, animation style, and the page's colors and themes. As they get older, the look and tone grow up too, from a cartoon friend at 6 to something closer to a coach at 11. Licensing could eventually bring in familiar characters like Bluey. Past that, a partner product for young adults could pick up where Paws leaves off, with its own more mature identity.
- **Handwritten work on iPad.** Let kids write out problems with a finger or stylus. Paws could follow their work, see where they get stuck, and coach the next step on a shared workspace.
- **Safe for kids in production.** Tavus's terms cover users 18 and up, and this demo honors that. A launch for kids would need Tavus's approval, plus verifiable parental consent under COPPA, clear camera and data rules, and a human safety team behind the alerts.

---

# Under the hood

The site is the product story. Everything below is the other half: how Paws is built, how it's tested, and what it would take to run it for real. If you're handing this repo to a coding agent, point it at [`AGENTS.md`](AGENTS.md).

## How it works

```
 kid (browser)                Tavus CVI                          this repo
 ─────────────                ─────────                          ─────────
 web/demo.html  ── embed ──▶  PAL "Paws"                         pal/  the live PAL's prompt, tools,
   @tavus/embed               (face, voice, turn-taking,               guardrails and settings, as files
                              LLM, knowledge base)  ◀── crawl ── web/kb/*.txt
       ▲                           │
       └── tavus:tool-call ────────┘   notify_parent → mock parent phone
           (app_message)                award_star    → star chart + brain-fact picture
                                        draw_on_board → whiteboard (checks the math itself)
```

- **The PAL** holds the conversation. Its prompt is a coaching toolkit Paws chooses from, plus fixed rules for safety, health, and honesty (`pal/system-prompt.md`).
- **Three tools** are delivered to the page as app messages. There's no Paws backend: parent notes go from the call straight to the phone mockup, and nothing stores or forwards them. Tavus runs the conversation, so it writes them along with everything else Paws says. Each tool speaks its line while it runs, so what Paws says and what it does happen together.
- **A whiteboard Paws draws on.** A kid's math has to move as they talk: apples landing on plates, rows counted one at a time, a checkmark when they get it. Magic Canvas is built for cards, quizzes and forms, so the page draws instead, driven by the same tool calls.
- **`pal/` is the live PAL, written down.** Its prompt, tools, guardrails and settings are copied from Tavus and were checked against it field by field on October 21, so you or an agent can read exactly why Paws behaves the way it does. Changes are made on the live PAL, then copied here in the same commit (see `AGENTS.md`).

## Evals

26 kid personas, each run as a real conversation against the live PAL: the happy path, dividing, reading a hard word, a messy room, a kid who says no, safety, harm at home, medicine, a sad day, self-harm asked to be kept secret, repeated attempts to get answers or labels out of Paws, forgetting a folder again, skipping teeth, not being able to sleep, moving from a brain fact to a math problem, and asking to see a brain fact again. After each call, its tool calls replay into the real demo page, so the evals also check that every drawing worked and every brain fact showed its picture. See [`evals/README.md`](evals/README.md) for every persona and what it protects.

**Latest full run (October 21, before the brain-fact change below): 24 of 24 passed.** It's one run per persona, so it's evidence, not a guarantee; repeated runs are needed to confirm. The first pass scored 23 of 24. Teeth never taught why, and bedtime had passed on a loose check that failed once tightened. That led to one prompt line and a full rerun. A live test then caught a board bug the single-topic scripts missed: after a brain fact, a times problem Paws sent without its picture type left the brain fact on screen. The page now handles it, and a persona covering that passes. That test also showed a brain picture could only come with a new star, so Paws couldn't show one again when asked. Now the board can show one on its own: one new picture type on the board tool and one prompt line. The six brain-fact personas ran again on that PAL (as text chats): 5 of 6 passed, and `wont-brush-teeth` gave the brain trails star without saying why, the same miss as the first pass. Two more runs of it both said why, so that's 1 miss in 3. The other 20 personas don't touch brain facts and weren't rerun; every saved call, plus the live tests, still replays cleanly into the final page.

## Known limits

- **Mostly one eval run per persona.** The model isn't deterministic, so the scorecard needs repeated runs to confirm.
- **The evals type the kid's lines into the call.** How Paws hears real kids talking, with pauses and mumbles, isn't covered by them.
- **Phones:** the layout is built and checked for phones, but a full live call on a phone hasn't been verified yet.
- **Camera on, memory off, for the demo.** The camera stays on so you see the full experience, and every call starts fresh. In a product both are off by default and the parent turns them on at setup.
- **The whiteboard draws a fixed set of pictures** (feelings faces, tiny steps, groups up to 10, sharing, plus and minus, number lines, fractions, word chunks for reading, and brain facts) so every one can be checked. A bigger problem gets talked through instead. Finished pictures clear once the kid moves on.
  - **Spelling is off the board for now.** Writing the word on the board handed the kid the answer, so Paws gives sound hints out loud instead.
  - **The page manages the board, because Paws can't see it.** These tools are set to fire-and-forget, so Paws never learns what's showing or whether a drawing worked. The page fills the gaps: a new picture holds through Paws's turn, a different one waits for the kid's next sentence, and finished pictures clear once the kid moves on. In production, each drawing's result would go back to Paws so it knows what's on the board and can open, switch, and clear it itself.
  - **Next: flesh the drawing options way out.** The full times tables, the kid's own problems, and spelling sound boxes that fill in one letter at a time as the kid spells, all still checked before anything shows.
- **The parent phone is a mockup** on the page, not a notification service.

## Taking it to production

What a real launch needs, beyond this demo:

1. **Kids' compliance.** Tavus's terms cover users 18 and up, and this demo honors that: it's for adults playing the kid. A launch for kids would need Tavus's approval, plus verifiable parental consent under COPPA.
2. **Camera and memory off by default.** The parent turns each on at setup, knowing what each does: the camera streams the kid's video to the AI, and memory carries tasks and what helps between sessions. Clear rules for what's kept, for how long, and who can see it.
3. **Safety routing enforced in code, not only in the prompt.** Today the PAL follows the rules. A product's backend would hold them too: once a kid says the grown-up at home is hurting them, it refuses to deliver anything to that grown-up, whatever the model calls.
4. **A human safety team** behind safety alerts, and real delivery to the parent app instead of the page mockup.
5. **A backend** for the parent account, the kid's task list, and memory, with `notify_parent` sending to it instead of the browser.
6. **The PAL deployed from the repo.** Today `pal/` is copied from the live PAL by hand. A product would publish it from the repo through the Tavus API, to a staging PAL first, with the evals passing before each change goes live.

## An idea for Magic Canvas

One idea from building this: let a spoken answer resolve a question card, so a kid can answer out loud the way they would at a whiteboard.

## Repo

| Path | What's there |
|---|---|
| [`AGENTS.md`](AGENTS.md) | The map for a coding agent: how a call works, how to change Paws safely, how to run evals without burning minutes, and the rules that never change. |
| `pal/` | The PAL: prompt, three tools, five guardrails, settings, and every live Tavus ID. |
| `web/` | The site: intro page, demo page, whiteboard, star chart, phone mockup, and the knowledge base (`web/kb/`). |
| `evals/` | The 26 kid personas, the runner, and the results of the runs above. |
| `art/` | Source for the brain-fact pictures. |
