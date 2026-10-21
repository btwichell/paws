// Page half of the Paws demo: the star chart, the board, the parent phone and the guide.
// The PAL calls notify_parent; Tavus delivers it here as a tavus:tool-call event.

const embed = document.querySelector("tavus-embed");
const feed = document.getElementById("feed");
const empty = document.getElementById("empty");
const tpl = document.getElementById("note-tpl");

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
    line.querySelector("b").textContent = kind === "win" ? "Try tonight:" : "What they said:";
    line.querySelector("span").textContent = tip;
  }

  empty.hidden = true;
  feed.prepend(note);
  phone.announce();
}

// Mom's phone is a drawer on the window's right edge: tucked away until the tour, a click or a new note
// brings it out.
const phone = (() => {
  const tab = document.getElementById("phone-tab");
  let inCall = false;
  let pinned = false; // opened by a click: stays open until hidden
  let timer;

  function set(open) {
    clearTimeout(timer);
    document.body.classList.toggle("phone-open", open);
    tab.setAttribute("aria-expanded", String(open));
  }
  tab.addEventListener("click", () => {
    pinned = true;
    set(true);
  });
  document.getElementById("phone-hide").addEventListener("click", () => {
    pinned = false;
    set(false);
  });
  // Slide out, then back in after a moment, unless someone opened it on purpose.
  function peek(ms) {
    set(true);
    if (!pinned) timer = setTimeout(() => set(false), ms);
  }
  return {
    show(open) {
      pinned = false;
      set(open);
    },
    callStarted() {
      inCall = true;
      pinned = false;
      set(false);
    },
    callEnded() {
      inCall = false;
      peek(2500);
    },
    // A new note slides the phone out long enough to read it.
    announce() {
      if (inCall) peek(9000);
    },
  };
})();

function reply(toolCallId, status, output) {
  if (!toolCallId) return;
  embed.sendMessage({
    event_type: "conversation.tool_result",
    properties: { tool_call_id: toolCallId, status, output },
  });
}

const stars = document.getElementById("stars");
const STAR = Doodles.svg(Doodles.object("star"), 22);
document.getElementById("stars-icon").innerHTML = STAR;
const starsEmpty = document.getElementById("stars-empty");

function awardStar(args, toolCallId) {
  const reason = clean(args.reason).slice(0, 60);
  if (!reason) {
    reply(toolCallId, "error", "reason is required");
    return;
  }
  const star = document.createElement("li");
  star.className = "star";
  star.innerHTML = `<span class="star-icon">${STAR}</span><span class="star-reason"></span>`;
  star.querySelector(".star-reason").textContent = reason;
  starsEmpty.hidden = true;
  stars.append(star);
  stars.scrollLeft = stars.scrollWidth; // phones keep the stars on one scrolling line: show the newest
  // The brain fact rides on the star, so the picture can't be skipped when Paws says the fact.
  if (args.brain_fact) PawsBoard.brainFact(args.brain_fact); // "none" when this star has no fact
  reply(toolCallId, "success", { stars: stars.querySelectorAll(".star").length });
}

function drawOnBoard(args, toolCallId) {
  const error = PawsBoard.draw(args);
  reply(toolCallId, error ? "error" : "success", error || { drawn: args.kind });
}

// Tapping a feelings choice answers for the child, exactly as if they had said it.
PawsBoard.onChoice((said) => embed.sendMessage(said));

// Finished sentences from the child (streaming partials carry a boolean "final").
embed.addEventListener("tavus:protocol-message", (e) => {
  const { event_type, properties } = e.detail || {};
  if (event_type === "conversation.utterance" && properties?.role === "user" && typeof properties.final !== "boolean") {
    PawsBoard.childSpoke(properties.speech);
  }
});

const HANDLERS = { award_star: awardStar, draw_on_board: drawOnBoard };

embed.addEventListener("tavus:tool-call", (e) => {
  const { name, arguments: raw, tool_call_id } = e.detail;
  if (name !== "notify_parent" && !HANDLERS[name]) return;

  // Arguments arrive as a JSON string, but accept an already-parsed object too.
  let args = raw;
  try {
    if (typeof raw === "string") args = JSON.parse(raw);
  } catch {}
  if (!args || typeof args !== "object") {
    reply(tool_call_id, "error", "arguments were not valid JSON");
    return;
  }

  if (HANDLERS[name]) {
    HANDLERS[name](args, tool_call_id);
    return;
  }

  const kind = clean(args.kind);
  // A safety alert always reaches the phone, even if the model left the headline blank.
  const headline = clean(args.headline) || (kind === "safety" ? "Paws flagged a safety concern. Please check in." : "");
  if (!KINDS.has(kind) || !headline) {
    reply(tool_call_id, "error", "kind must be win, heads_up or safety, and headline is required");
    return;
  }

  showNotification({ kind, headline, why_it_worked: clean(args.why_it_worked), tip: clean(args.tip) });
  reply(tool_call_id, "success", { delivered: true, kind });
});

// The guide is a drawer on the window's left edge: tucked away until the tour or a click brings it out,
// and slid away when the call starts so Paws is in full view.
const guide = (() => {
  const tab = document.getElementById("guide-tab");
  function set(open) {
    document.body.classList.toggle("guide-open", open);
    tab.setAttribute("aria-expanded", String(open));
  }
  tab.addEventListener("click", () => set(true));
  document.getElementById("guide-hide").addEventListener("click", () => set(false));
  return { show: set, callStarted: () => set(false) };
})();

// Phones: the guide and Mom's phone are sheets over the page, so a tap outside one puts it away.
const phoneWidth = matchMedia("(max-width: 640px)");
document.addEventListener("click", (e) => {
  if (!phoneWidth.matches || document.body.classList.contains("tour-on")) return;
  const open = e.target.closest(".guide, .guide-tab") ? "guide" : e.target.closest(".drawer, .drawer-tab") ? "phone" : null;
  if (open !== "guide" && document.body.classList.contains("guide-open")) guide.show(false);
  if (open !== "phone" && document.body.classList.contains("phone-open")) phone.show(false);
});

// Each call starts fresh: the last call's stars and phone notes belong to that call, not the page.
embed.addEventListener("tavus:conversation-started", () => {
  stars.querySelectorAll(".star").forEach((s) => s.remove());
  starsEmpty.hidden = false;
  feed.querySelectorAll(".note").forEach((n) => n.remove());
  empty.hidden = false;
  guide.callStarted();
  phone.callStarted();
});
embed.addEventListener("tavus:conversation-ended", () => {
  PawsBoard.clear();
  phone.callEnded();
});

// Phone clock.
function tick() {
  const now = new Date();
  document.getElementById("clock").textContent = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  document.getElementById("date").textContent = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
}
tick();
setInterval(tick, 30000);
