// Page half of the Paws demo: the parent phone and the cue cards.
// The PAL calls notify_parent; Tavus delivers it here as a tavus:tool-call event.

const embed = document.querySelector("tavus-embed");
const feed = document.getElementById("feed");
const empty = document.getElementById("empty");
const tpl = document.getElementById("note-tpl");
const cues = document.querySelectorAll(".cue");
const cueHint = document.getElementById("cue-hint");

const KINDS = new Set(["win", "heads_up", "safety"]);
const FLAGS = { heads_up: "HEADS-UP", safety: "DEMO SAFETY ALERT" };
const MAX_LEN = 280;

function clean(value) {
  return typeof value === "string" ? value.trim().slice(0, MAX_LEN) : "";
}

function showNotification({ kind, headline, why_it_worked, tip }) {
  const note = tpl.content.firstElementChild.cloneNode(true);
  note.classList.add(`note-${kind}`);
  note.querySelector(".note-headline").textContent = headline;

  if (FLAGS[kind]) {
    const flag = note.querySelector(".note-flag");
    flag.textContent = FLAGS[kind];
    flag.hidden = false;
  } else if (why_it_worked) {
    const why = note.querySelector(".note-why");
    why.hidden = false;
    why.querySelector("span").textContent = why_it_worked;
  }

  if (tip) {
    const line = note.querySelector(".note-tip");
    line.hidden = false;
    line.querySelector("b").textContent = kind === "win" ? "Try tonight:" : "What she said:";
    line.querySelector("span").textContent = tip;
  }

  empty.hidden = true;
  feed.prepend(note);
}

function reply(toolCallId, status, output) {
  if (!toolCallId) return;
  embed.sendMessage({
    event_type: "conversation.tool_result",
    properties: { tool_call_id: toolCallId, status, output },
  });
}

const stars = document.getElementById("stars");
const starsEmpty = document.getElementById("stars-empty");

function awardStar(args, toolCallId) {
  const reason = clean(args.reason).slice(0, 60);
  if (!reason) {
    reply(toolCallId, "error", "reason is required");
    return;
  }
  const star = document.createElement("li");
  star.className = "star";
  star.innerHTML = '<span class="star-icon">⭐</span><span class="star-reason"></span>';
  star.querySelector(".star-reason").textContent = reason;
  starsEmpty.hidden = true;
  stars.append(star);
  reply(toolCallId, "success", { stars: stars.querySelectorAll(".star").length });
}

// Brain-fact pictures live in web/brain/; the tool's enum names the file.
const BRAIN_FACTS = {
  splash: "The want-to splash",
  "sticky-notes": "Your brain's sticky notes",
  "starting-hill": "Starting is the hardest part",
  "growing-boss": "The brain boss is still growing",
  wiggle: "Wiggle to wake up",
  "name-it": "Say it to shrink it",
  "brain-trails": "Brain trails",
  "busy-brain-strengths": "What busy brains are great at",
};
const brain = document.getElementById("brain");
const brainImg = document.getElementById("brain-img");

function showBrainPicture(args, toolCallId) {
  const fact = clean(args.fact);
  if (!Object.hasOwn(BRAIN_FACTS, fact)) {
    reply(toolCallId, "error", `fact must be one of: ${Object.keys(BRAIN_FACTS).join(", ")}`);
    return;
  }
  brainImg.src = `brain/${fact}.png`;
  brainImg.alt = BRAIN_FACTS[fact];
  brain.hidden = false;
  brain.classList.remove("brain-in");
  void brain.offsetWidth; // restart the entrance animation for each new picture
  brain.classList.add("brain-in");
  reply(toolCallId, "success", { shown: fact });
}

const HANDLERS = { award_star: awardStar, show_brain_picture: showBrainPicture };

embed.addEventListener("tavus:tool-call", (e) => {
  const { name, arguments: raw, tool_call_id } = e.detail;
  if (name !== "notify_parent" && !HANDLERS[name]) return;

  let args;
  try {
    args = JSON.parse(raw);
  } catch {
    reply(tool_call_id, "error", "arguments were not valid JSON");
    return;
  }

  if (HANDLERS[name]) {
    HANDLERS[name](args, tool_call_id);
    return;
  }

  const kind = clean(args.kind);
  const headline = clean(args.headline);
  if (!KINDS.has(kind) || !headline) {
    reply(tool_call_id, "error", "kind must be win, heads_up or safety, and headline is required");
    return;
  }

  showNotification({ kind, headline, why_it_worked: clean(args.why_it_worked), tip: clean(args.tip) });
  reply(tool_call_id, "success", { delivered: true, kind });
});

// Cue cards: tapping one says the line for the visitor (conversation.respond).
function setCues(live) {
  cues.forEach((b) => (b.disabled = !live));
  cueHint.textContent = live
    ? "Say it out loud, or tap to send it."
    : "Start the call first, then the buttons wake up.";
}

setCues(false);
embed.addEventListener("tavus:conversation-started", () => setCues(true));
embed.addEventListener("tavus:conversation-ended", () => setCues(false));
cues.forEach((b) => b.addEventListener("click", () => embed.sendMessage(b.dataset.say)));

// Phone clock.
function tick() {
  const now = new Date();
  document.getElementById("clock").textContent = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  document.getElementById("date").textContent = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
}
tick();
setInterval(tick, 30000);
