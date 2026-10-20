// The Paws board: the whiteboard beside the video that Paws "draws on" through the draw_on_board tool.
// Every picture is built from numbers the PAL passes in, and no picture has a slot for the answer,
// so the board can teach an idea without giving the answer away.

const PawsBoard = (() => {
  const board = document.getElementById("board");
  const title = document.getElementById("board-title");
  const body = document.getElementById("board-body");
  let onChoice = () => {};
  let awaitingAnswer = false;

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

  const int = (v, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : null);
  const text = (v, max = 40) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const emoji = (v) => Array.from(text(v, 16)).slice(0, 2).join("") || "🍎";

  function el(tag, cls, content) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (content !== undefined) node.textContent = content;
    return node;
  }

  // Each drawn piece gets an increasing delay, so the picture appears stroke by stroke.
  function drawn(node, order) {
    node.classList.add("ink");
    node.style.animationDelay = `${order * 70}ms`;
    return node;
  }

  function items(count, item, crossedFrom = Infinity) {
    const row = el("div", "items");
    for (let i = 0; i < count; i++) {
      const piece = drawn(el("span", "item", item), i);
      if (i >= crossedFrom) piece.classList.add("crossed");
      row.append(piece);
    }
    return row;
  }

  const KINDS = {
    brain_fact(a) {
      if (!Object.hasOwn(BRAIN_FACTS, a.fact)) return `fact must be one of: ${Object.keys(BRAIN_FACTS).join(", ")}`;
      const img = drawn(el("img", "brain-img"), 0);
      img.src = `brain/${a.fact}.png`;
      img.alt = BRAIN_FACTS[a.fact];
      return { title: "🧠 Brain fact", nodes: [img] };
    },

    feelings(a) {
      const choices = Array.isArray(a.choices) ? a.choices.slice(0, 3) : [];
      const valid = choices.map((c) => ({ emoji: emoji(c?.emoji), label: text(c?.label, 20) })).filter((c) => c.label);
      if (valid.length < 2) return "feelings needs 2 or 3 choices, each with an emoji and a label";
      const row = el("div", "choices");
      valid.forEach((c, i) => {
        const btn = drawn(el("button", "choice"), i * 3);
        btn.append(el("span", "choice-emoji", c.emoji), el("span", "choice-label", c.label));
        btn.addEventListener("click", () => {
          clear();
          onChoice(`I feel ${c.label.toLowerCase()}.`);
        });
        row.append(btn);
      });
      return { title: text(a.title, 60) || "How does it feel?", nodes: [row, el("p", "hint", "Say it or tap it")], awaitingAnswer: true };
    },

    tiny_steps(a) {
      const steps = (Array.isArray(a.steps) ? a.steps : []).map((s) => text(s, 60)).filter(Boolean).slice(0, 3);
      if (!steps.length) return "tiny_steps needs 1 to 3 steps";
      const done = int(a.done, 0, steps.length) ?? 0;
      const list = el("ol", "steps");
      steps.forEach((s, i) => {
        const li = drawn(el("li", i < done ? "step done" : "step"), i * 3);
        li.append(el("span", "box", i < done ? "✓" : ""), el("span", "", s));
        list.append(li);
      });
      return { title: text(a.title, 60) || "Tiny steps", nodes: [list] };
    },

    groups(a) {
      const groups = int(a.groups, 1, 10);
      const per = int(a.per_group, 1, 10);
      if (!groups || !per) return "groups needs groups (1-10) and per_group (1-10)";
      const item = emoji(a.item);
      const grid = el("div", "groups");
      for (let g = 0; g < groups; g++) {
        const row = items(per, item);
        [...row.children].forEach((c, i) => (c.style.animationDelay = `${(g * per + i) * 45}ms`));
        grid.append(row);
      }
      return { title: text(a.title, 60) || `${groups} groups of ${per}`, nodes: [grid] };
    },

    share(a) {
      const total = int(a.total, 1, 30);
      const plates = int(a.groups, 1, 6);
      if (!total || !plates) return "share needs total (1-30) and groups (1-6 plates)";
      const pile = items(total, emoji(a.item));
      const row = el("div", "plates");
      for (let p = 0; p < plates; p++) row.append(drawn(el("span", "plate"), total + p));
      return { title: text(a.title, 60) || `Share ${total} onto ${plates} plates`, nodes: [pile, row] };
    },

    add(a) {
      const x = int(a.a, 0, 20);
      const y = int(a.b, 0, 20);
      if (x === null || y === null) return "add needs a and b (0-20)";
      const item = emoji(a.item);
      const row = el("div", "sum");
      const plus = drawn(el("span", "op", "+"), x);
      const second = items(y, item);
      [...second.children].forEach((c, i) => (c.style.animationDelay = `${(x + 1 + i) * 70}ms`));
      row.append(items(x, item), plus, second);
      return { title: text(a.title, 60) || `${x} and ${y} more`, nodes: [row] };
    },

    take_away(a) {
      const x = int(a.a, 1, 20);
      const y = int(a.b, 0, 20);
      if (!x || y === null || y > x) return "take_away needs a (1-20) and b (0 to a)";
      return { title: text(a.title, 60) || `${x} take away ${y}`, nodes: [items(x, emoji(a.item), x - y)] };
    },

    number_line(a) {
      const start = int(a.start, 0, 100);
      const jump = int(a.jump, 1, 25);
      const jumps = int(a.jumps, 1, 10);
      if (start === null || !jump || !jumps) return "number_line needs start (0-100), jump (1-25) and jumps (1-10)";
      const end = start + jump * jumps;
      const W = 400, pad = 24, span = W - pad * 2;
      const x = (n) => pad + ((n - start) / (end - start)) * span;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", `0 0 ${W} 130`);
      svg.classList.add("line-svg");
      const add = (tag, attrs, order, label) => {
        const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
        for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
        if (label !== undefined) n.textContent = label;
        drawn(n, order);
        svg.append(n);
      };
      add("line", { x1: pad - 10, y1: 90, x2: W - pad + 10, y2: 90, class: "axis" }, 0);
      for (let i = 0; i <= jumps; i++) {
        const n = start + i * jump;
        add("line", { x1: x(n), y1: 82, x2: x(n), y2: 98, class: "tick" }, 1);
        // Only the start is labeled; the landing spot is the child's to find.
        if (i === 0) add("text", { x: x(n), y: 122, class: "tick-label" }, 1, String(n));
        if (i === jumps) add("text", { x: x(n), y: 122, class: "tick-label mystery" }, jumps * 3 + 2, "?");
      }
      for (let i = 0; i < jumps; i++) {
        const a1 = x(start + i * jump), a2 = x(start + (i + 1) * jump);
        add("path", { d: `M${a1} 86 Q${(a1 + a2) / 2} ${40 - Math.min(20, jumps)} ${a2} 86`, class: "hop" }, i * 3 + 2);
        add("text", { x: (a1 + a2) / 2, y: 44, class: "hop-label" }, i * 3 + 3, `+${jump}`);
      }
      return { title: text(a.title, 60) || `Start at ${start}, hop ${jumps} times`, nodes: [svg] };
    },

    fraction(a) {
      const parts = int(a.parts, 2, 12);
      const shaded = int(a.shaded, 0, 12);
      if (!parts || shaded === null || shaded > parts) return "fraction needs parts (2-12) and shaded (0 to parts)";
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 200 200");
      svg.classList.add("pizza");
      for (let i = 0; i < parts; i++) {
        const t0 = (i / parts) * 2 * Math.PI - Math.PI / 2, t1 = ((i + 1) / parts) * 2 * Math.PI - Math.PI / 2;
        const p = (t) => `${100 + 86 * Math.cos(t)} ${100 + 86 * Math.sin(t)}`;
        const slice = document.createElementNS("http://www.w3.org/2000/svg", "path");
        slice.setAttribute("d", `M100 100 L${p(t0)} A86 86 0 ${t1 - t0 > Math.PI ? 1 : 0} 1 ${p(t1)} Z`);
        slice.setAttribute("class", i < shaded ? "slice shaded" : "slice");
        svg.append(drawn(slice, i * 2));
      }
      return { title: text(a.title, 60) || `${shaded} of ${parts} slices`, nodes: [svg] };
    },

    word_chunks(a) {
      const chunks = (Array.isArray(a.chunks) ? a.chunks : []).map((c) => text(c, 12)).filter(Boolean).slice(0, 6);
      if (!chunks.length) return "word_chunks needs 1 to 6 chunks";
      const row = el("div", "chunks");
      chunks.forEach((c, i) => {
        if (i) row.append(drawn(el("span", "dot", "·"), i * 4 - 1));
        row.append(drawn(el("span", "chunk", c), i * 4));
      });
      return { title: text(a.title, 60) || "Say it in pieces", nodes: [row] };
    },
  };

  function show({ title: heading, nodes }) {
    title.textContent = heading;
    body.replaceChildren(...nodes);
    board.classList.remove("blank", "board-in");
    void board.offsetWidth; // restart the entrance for every new drawing
    board.classList.add("board-in");
  }

  function clear() {
    awaitingAnswer = false;
    board.classList.add("blank");
    title.textContent = "";
    body.replaceChildren(el("p", "board-empty", "Paws draws here ✏️"));
  }

  // Returns null when drawn, or an error string the page sends back as the tool result.
  function draw(args) {
    if (args.kind === "clear") {
      clear();
      return null;
    }
    const make = Object.hasOwn(KINDS, args.kind) ? KINDS[args.kind] : null;
    if (!make) return `kind must be one of: ${[...Object.keys(KINDS), "clear"].join(", ")}`;
    const result = make(args);
    if (typeof result === "string") return result;
    show(result);
    awaitingAnswer = Boolean(result.awaitingAnswer);
    return null;
  }

  // A question card is answered by voice as often as by tap; either way it goes away.
  function childSpoke() {
    if (awaitingAnswer) clear();
  }

  clear();

  return { draw, clear, childSpoke, onChoice: (fn) => (onChoice = fn) };
})();
