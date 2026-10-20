// The quick tour after "Enter" on the intro page: each drawer opens in turn with a short note beside
// it, then the visitor is handed to the call. It only runs when the page is opened with ?tour.
(() => {
  if (!new URLSearchParams(location.search).has("tour")) return;
  history.replaceState(null, "", location.pathname); // a reload lands on the demo, not the tour

  const board = document.getElementById("side");
  const stars = document.querySelector(".stars");
  const embedBox = document.querySelector(".embed-box");

  const STEPS = [
    {
      title: "Your guide",
      body: "What Paws is, plus things to try as the kid. It tucks away when the call starts. Reopen it from the Guide tab any time.",
      open: () => guide.show(true),
      target: () => document.getElementById("guide"),
      side: "right",
    },
    {
      title: "Mom's phone",
      body: "What a parent gets: wins the kid chose to share, health heads-ups, and safety alerts. It slides out on its own when a note arrives.",
      open: () => phone.show(true),
      target: () => document.getElementById("drawer"),
      side: "left",
    },
    {
      title: "Paws's whiteboard and stars",
      body: "Paws draws here while you talk: feelings, tiny steps, and problems worked out together one move at a time. Stars for real effort land on the chart below.",
      target: () => board,
      also: () => stars,
      side: "left",
    },
    {
      title: "You're the kid",
      body: "Start the conversation and talk out loud. Paws thinks you're Maya, age 8, until you tell it your name.",
      target: () => embedBox,
      side: "right",
      last: true,
    },
  ];

  const pop = document.createElement("div");
  pop.className = "tour-pop";
  pop.setAttribute("role", "dialog");
  pop.innerHTML = `<p class="tour-count"></p><h3 class="tour-title"></h3><p class="tour-body"></p>
    <div class="tour-actions"><button class="tour-skip" type="button">Skip tour</button><button class="tour-next" type="button"></button></div>`;
  document.body.append(pop);

  let i = -1;
  let focused = [];

  function place(step) {
    const narrow = matchMedia("(max-width: 900px)").matches;
    pop.dataset.side = narrow ? "bottom" : step.side;
    if (narrow) { pop.style.left = pop.style.top = ""; return; } // docked to the bottom on phones
    const r = step.target().getBoundingClientRect();
    const w = pop.offsetWidth, h = pop.offsetHeight, gap = 18;
    let left = step.side === "right" ? r.right + gap : r.left - w - gap;
    let top = r.top + Math.min(r.height, innerHeight) / 2 - h / 2;
    left = Math.max(12, Math.min(left, innerWidth - w - 12));
    top = Math.max(12, Math.min(top, innerHeight - h - 12));
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }

  function show(n) {
    focused.forEach((el) => el.classList.remove("tour-focus"));
    guide.show(false);
    phone.show(false);
    i = n;
    const step = STEPS[n];
    if (!step) return end();
    step.open?.();
    focused = [step.target(), step.also?.()].filter(Boolean);
    focused.forEach((el) => el.classList.add("tour-focus"));
    pop.querySelector(".tour-count").textContent = `${n + 1} of ${STEPS.length}`;
    pop.querySelector(".tour-title").textContent = step.title;
    pop.querySelector(".tour-body").textContent = step.body;
    pop.querySelector(".tour-next").textContent = step.last ? "Let's go" : "Next";
    pop.querySelector(".tour-skip").hidden = Boolean(step.last);
    pop.classList.remove("in");
    setTimeout(() => { place(step); pop.classList.add("in"); }, step.open ? 420 : 60); // after the drawer slides out
  }

  function end() {
    focused.forEach((el) => el.classList.remove("tour-focus"));
    guide.show(false);
    phone.show(false);
    pop.remove();
    removeEventListener("resize", onResize);
  }

  const onResize = () => STEPS[i] && place(STEPS[i]);
  addEventListener("resize", onResize);
  pop.querySelector(".tour-next").addEventListener("click", () => show(i + 1));
  pop.querySelector(".tour-skip").addEventListener("click", end);
  document.querySelector("tavus-embed").addEventListener("tavus:conversation-started", () => pop.isConnected && end());

  setTimeout(() => show(0), 500);
})();
