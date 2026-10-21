// The Paws board: the whiteboard beside the video that Paws "draws on" through the draw_on_board tool.
// The board remembers what it shows. Calling the same picture again with a bigger step animates the
// work forward one piece at a time (apples hop onto plates, hops land on the number line), so the
// child can count along. The answer is written only when Paws sends it AND it matches the math the
// board works out itself, so the board can never show a wrong or unearned answer.

const PawsBoard = (() => {
  const board = document.getElementById("board");
  const title = document.getElementById("board-title");
  const body = document.getElementById("board-body");
  const NS = "http://www.w3.org/2000/svg";
  const W = 400, H = 320;
  const STEP_MS = 650; // pace of one counted piece, slow enough to count along
  let onChoice = () => {};
  let current = null; // { kind, key, scene }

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

  // Models sometimes send numbers as text ("6"), so whole numbers in either form count.
  const int = (v, min, max) => {
    const n = typeof v === "string" && /^\s*-?\d+\s*$/.test(v) ? Number(v) : v;
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
  };
  // Kid-facing text never carries emoji, whatever the model sends.
  const text = (v, max = 40) => (typeof v === "string" ? v.replace(/\p{Extended_Pictographic}|️|‍/gu, "").trim().slice(0, max) : "");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function el(tag, cls, content) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (content !== undefined) node.textContent = content;
    return node;
  }
  function svgEl(tag, attrs = {}, parent) {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.append(node);
    return node;
  }
  function canvas() {
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "scene" });
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    return svg;
  }
  // A doodle positioned with a CSS transform (so it can glide), popped in by an inner group.
  function piece(parent, name, x, y, size, delay = 0) {
    const outer = svgEl("g", {}, parent);
    outer.style.transform = `translate(${x}px, ${y}px) scale(${size / 40})`;
    const inner = svgEl("g", { class: "ink", filter: "url(#marker)" }, outer);
    inner.style.animationDelay = `${delay}ms`;
    inner.innerHTML = Doodles.object(name);
    outer.pos = { x, y, s: size / 40 };
    return outer;
  }
  function glide(node, x, y, s = node.pos.s, ms = 520) {
    const from = node.style.transform, was = node.pos;
    const to = `translate(${x}px, ${y}px) scale(${s})`;
    const arc = `translate(${(was.x + x) / 2}px, ${Math.min(was.y, y) - 26}px) scale(${s * 1.1})`;
    node.style.transform = to;
    node.pos = { x, y, s };
    node.animate([{ transform: from }, { transform: arc, offset: 0.5 }, { transform: to }],
      { duration: ms, easing: "ease-in-out" });
  }
  function label(parent, x, y, str, cls = "", size = 22) {
    const t = svgEl("text", { x, y, class: `scene-text ${cls}`, "font-size": size }, parent);
    t.textContent = str;
    return t;
  }
  // A marker stroke that draws itself.
  function stroke(parent, d, cls = "", ms = 450, delay = 0) {
    const p = svgEl("path", { d, class: `stroke ${cls}` }, parent);
    const len = (p.isConnected && p.getTotalLength()) || 1000; // not on screen yet: any length longer than the path works
    p.style.strokeDasharray = len;
    p.style.strokeDashoffset = len;
    p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: ms, delay, fill: "forwards", easing: "ease-out" });
    return p;
  }
  // The finished math, written across the bottom with a check and a little burst of stars.
  function writeResult(svg, line) {
    const g = svgEl("g", { class: "result" }, svg);
    const t = label(g, W / 2, H - 14, line, "result-text", 30);
    t.classList.add("ink");
    // Measure the line so the check and stars sit past its ends, and shrink a long line until the check fits.
    const most = W / 2 - 56;
    let half = (t.isConnected ? t.getComputedTextLength() : line.length * 12.8) / 2;
    if (half > most) {
      t.setAttribute("font-size", (30 * most) / half);
      half = most;
    }
    stroke(g, `M${W / 2 + half + 8} ${H - 26} l7 8 l14 -18`, "check", 380, 250);
    const out = (min, pad) => Math.max(min, half + pad);
    [[-out(178, 36), -6], [out(182, 40), -10], [-out(160, 22), -30], [out(168, 30), -32]].forEach(([dx, dy], i) => {
      const star = piece(g, "star", W / 2 + dx, H - 20 + dy, 18, 300 + i * 90);
      star.classList.add("burst");
    });
  }

  // ---- Math scenes. Each knows its own answer (solve) and how to move forward (go). ----

  const scenes = {
    groups(a) {
      const g = int(a.groups, 1, 10), per = int(a.per_group, 1, 10);
      if (!g || !per) return "groups needs groups (1-10) and per_group (1-10)";
      const item = Doodles.objects.includes(a.item) ? a.item : "apple";
      const svg = canvas();
      const cell = Math.min(40, 300 / per, 236 / g);
      const x0 = (W - per * cell) / 2 - 22, y0 = 20 + (250 - g * cell) / 2;
      const rows = [];
      for (let r = 0; r < g; r++) {
        const y = y0 + r * cell;
        const box = svgEl("rect", { x: x0 - 4, y: y + 2, width: per * cell + 8, height: cell - 4, rx: 10, class: "group-box" }, svg);
        for (let c = 0; c < per; c++) piece(svg, item, x0 + (c + 0.5) * cell, y + cell / 2, cell * 0.82, (r * per + c) * 40);
        const tag = label(svg, x0 + per * cell + 30, y + cell / 2 + 7, "", "count", Math.min(24, cell * 0.7));
        rows.push({ box, tag });
      }
      let done = 0, revealed = false;
      return {
        svg, maxStep: g, solve: g * per,
        title: `${g} groups of ${per}`,
        async go(step) {
          // Count one group at a time; the last running total stays a "?" until the answer is earned.
          while (done < step) {
            const r = rows[done];
            r.box.classList.add("counted");
            done++;
            r.tag.textContent = done === g && !revealed ? "?" : String(done * per);
            r.tag.classList.add("ink");
            await wait(STEP_MS);
          }
        },
        reveal(ans) {
          revealed = true;
          rows[g - 1].tag.textContent = String(ans);
          writeResult(svg, `${g} groups of ${per} = ${ans}`);
        },
      };
    },

    share(a) {
      const total = int(a.total, 1, 30), k = int(a.groups, 1, 6);
      if (!total || !k) return "share needs total (1-30) and groups (1-6 plates)";
      const item = Doodles.objects.includes(a.item) ? a.item : "cookie";
      const svg = canvas();
      // Everything sits in one group so the finished share can settle up into the space the pile left.
      const stage = svgEl("g", { class: "lift" }, svg);
      const cols = Math.min(total, 10), cell = 32;
      const px0 = (W - cols * cell) / 2;
      const r = Math.min(46, 360 / (k * 2.3));
      const gap = (W - k * 2 * r) / (k + 1);
      const plates = Array.from({ length: k }, (_, i) => {
        const cx = gap + r + i * (2 * r + gap), cy = 214;
        svgEl("ellipse", { cx, cy, rx: r, ry: r * 0.82, class: "plate" }, stage);
        return { cx, cy, n: 0, tag: label(stage, cx, cy - r * 0.82 - 8, "", "count", 24) };
      });
      const items = Array.from({ length: total }, (_, i) =>
        piece(stage, item, px0 + ((i % cols) + 0.5) * cell, 34 + Math.floor(i / cols) * cell, cell * 0.85, i * 40));
      const perPlate = Math.ceil(total / k);
      const pc = Math.ceil(Math.sqrt(perPlate)), slot = Math.min(22, (r * 1.45) / pc);
      let done = 0;
      // Once every plate has its share, lift the plates and result toward the middle of the board,
      // stopping short of any leftovers still waiting in the pile.
      const settle = () => {
        const waiting = items.slice(done).map((n) => n.pos.y);
        const lift = Math.max(0, Math.min(70, waiting.length ? Math.min(...waiting) - 24 : 70));
        stage.style.transition = "transform .7s ease";
        stage.style.transform = `translateY(${-lift}px)`;
      };
      return {
        svg, maxStep: total - (total % k), solve: Math.floor(total / k),
        title: `Share ${total} onto ${k} plates`,
        async go(step) {
          // One at a time onto the plates in turn, the way kids deal cards.
          while (done < step) {
            const p = plates[done % k], s = p.n++;
            const x = p.cx + ((s % pc) - (pc - 1) / 2) * slot, y = p.cy + (Math.floor(s / pc) - (Math.ceil(perPlate / pc) - 1) / 2) * slot;
            glide(items[done], x, y, (slot * 0.95) / 40);
            done++;
            await wait(STEP_MS);
          }
          if (done >= total - (total % k)) settle();
        },
        reveal(ans) {
          plates.forEach((p) => { p.tag.textContent = String(ans); p.tag.classList.add("ink"); });
          const left = total % k;
          writeResult(stage, `${total} shared by ${k} = ${ans} each` + (left ? `, ${left} left over` : ""));
        },
      };
    },

    add(a) {
      const x = int(a.a, 0, 20), y = int(a.b, 0, 20);
      if (x === null || y === null || x + y === 0) return "add needs a and b (0-20)";
      const item = Doodles.objects.includes(a.item) ? a.item : "star";
      const svg = canvas();
      const grid = (n, left, width) => {
        const cols = Math.min(n, 5), cell = Math.min(34, width / Math.max(cols, 1));
        const ox = left + (width - cols * cell) / 2;
        return (i) => [ox + ((i % cols) + 0.5) * cell, 90 + Math.floor(i / cols) * cell, cell * 0.85];
      };
      const ga = grid(x, 10, 170), gb = grid(y, 220, 170);
      const all = [];
      for (let i = 0; i < x; i++) { const [px, py, s] = ga(i); all.push(piece(svg, item, px, py, s, i * 50)); }
      const plus = label(svg, W / 2, 120, "+", "op", 46);
      for (let i = 0; i < y; i++) { const [px, py, s] = gb(i); all.push(piece(svg, item, px, py, s, (x + i) * 50 + 200)); }
      let merged = false;
      return {
        svg, maxStep: 1, solve: x + y,
        title: `${x} and ${y} more`,
        async go(step) {
          if (step < 1 || merged) return;
          merged = true;
          // Slide everything into one pile so it can be counted together.
          plus.classList.add("fade-out");
          const n = x + y, cols = Math.min(n, 10), cell = Math.min(34, 380 / cols), ox = (W - cols * cell) / 2;
          for (let i = 0; i < n; i++) {
            glide(all[i], ox + ((i % cols) + 0.5) * cell, 90 + Math.floor(i / cols) * cell, (cell * 0.85) / 40, 600);
            if (i >= x) await wait(STEP_MS / 2);
          }
        },
        reveal(ans) { writeResult(svg, `${x} + ${y} = ${ans}`); },
      };
    },

    take_away(a) {
      const x = int(a.a, 1, 20), y = int(a.b, 0, 20);
      if (!x || y === null || y > x) return "take_away needs a (1-20) and b (0 to a)";
      const item = Doodles.objects.includes(a.item) ? a.item : "balloon";
      const svg = canvas();
      const cols = Math.min(x, 10), cell = Math.min(36, 380 / cols), ox = (W - cols * cell) / 2;
      const items = Array.from({ length: x }, (_, i) => {
        const px = ox + ((i % cols) + 0.5) * cell, py = 110 + Math.floor(i / cols) * cell * 1.1;
        return { node: piece(svg, item, px, py, cell * 0.85, i * 50), px, py, half: cell * 0.36 };
      });
      let done = 0;
      return {
        svg, maxStep: y, solve: x - y,
        title: `${x} take away ${y}`,
        async go(step) {
          // Cross them out from the end, one at a time.
          while (done < Math.min(step, y)) {
            const it = items[x - 1 - done];
            it.node.classList.add("gone");
            stroke(svg, `M${it.px - it.half} ${it.py - it.half} L${it.px + it.half} ${it.py + it.half} M${it.px + it.half} ${it.py - it.half} L${it.px - it.half} ${it.py + it.half}`, "cross", 300);
            done++;
            await wait(STEP_MS);
          }
        },
        reveal(ans) { writeResult(svg, `${x} take away ${y} = ${ans}`); },
      };
    },

    number_line(a) {
      const start = int(a.start, 0, 100), jump = int(a.jump, 1, 25), jumps = int(a.jumps, 1, 10);
      if (start === null || !jump || !jumps) return "number_line needs start (0-100), jump (1-25) and jumps (1-10)";
      const end = start + jump * jumps, pad = 30, span = W - pad * 2;
      const xAt = (n) => pad + ((n - start) / (end - start)) * span;
      const svg = canvas();
      stroke(svg, `M${pad - 14} 200 L${W - pad + 14} 200`, "axis", 500);
      for (let i = 0; i <= jumps; i++) stroke(svg, `M${xAt(start + i * jump)} 190 L${xAt(start + i * jump)} 210`, "axis", 200, 300 + i * 60);
      label(svg, xAt(start), 240, String(start), "ink", 24);
      const landing = label(svg, xAt(end), 240, "", "count", 26);
      const hopper = piece(svg, "ball", xAt(start), 180, 22, 400);
      let done = 0, revealed = false;
      return {
        svg, maxStep: jumps, solve: end,
        title: `Start at ${start}, ${jumps} hop${jumps > 1 ? "s" : ""} of ${jump}`,
        async go(step) {
          // Hop, land, say the number; the final landing stays a "?" until the answer is earned.
          while (done < step) {
            const x1 = xAt(start + done * jump), x2 = xAt(start + (done + 1) * jump);
            stroke(svg, `M${x1} 194 Q${(x1 + x2) / 2} ${150 - Math.min(30, jumps * 2)} ${x2} 194`, "hop", 450);
            label(svg, (x1 + x2) / 2, 140 - Math.min(30, jumps * 2), `+${jump}`, "hop-label ink", 18);
            glide(hopper, x2, 180, hopper.pos.s, 450);
            done++;
            if (done < jumps) label(svg, x2, 240, String(start + done * jump), "ink", 20);
            else if (!revealed) { landing.textContent = "?"; landing.classList.add("ink"); }
            await wait(STEP_MS);
          }
        },
        reveal(ans) {
          revealed = true;
          landing.textContent = String(ans);
          writeResult(svg, start === 0 ? `${jumps} hops of ${jump} = ${ans}` : `${start} + ${jump * jumps} = ${ans}`);
        },
      };
    },

    fraction(a) {
      const parts = int(a.parts, 2, 12), shaded = int(a.shaded, 0, 12);
      if (!parts || shaded === null || shaded > parts) return "fraction needs parts (2-12) and shaded (0 to parts)";
      const svg = canvas();
      const cx = W / 2, cy = 130, r = 100;
      const p = (t) => `${cx + r * Math.cos(t)} ${cy + r * Math.sin(t)}`;
      const slices = Array.from({ length: parts }, (_, i) => {
        const t0 = (i / parts) * 2 * Math.PI - Math.PI / 2, t1 = ((i + 1) / parts) * 2 * Math.PI - Math.PI / 2;
        const s = svgEl("path", { d: `M${cx} ${cy} L${p(t0)} A${r} ${r} 0 0 1 ${p(t1)} Z`, class: "slice ink" }, svg);
        s.style.animationDelay = `${i * 60}ms`;
        return s;
      });
      let done = 0;
      return {
        svg, maxStep: shaded, solve: `${shaded}/${parts}`, defaultStep: shaded,
        title: `A pizza cut into ${parts} slices`,
        async go(step) {
          while (done < Math.min(step, shaded)) {
            slices[done++].classList.add("shaded");
            await wait(STEP_MS / 1.5);
          }
        },
        reveal() { writeResult(svg, `${shaded} out of ${parts} slices = ${shaded}/${parts}`); },
      };
    },

    word_chunks(a) {
      const chunks = (Array.isArray(a.chunks) ? a.chunks : []).map((c) => text(c, 12)).filter(Boolean).slice(0, 6);
      if (!chunks.length) return "word_chunks needs 1 to 6 chunks";
      const svg = canvas();
      const size = Math.min(52, 330 / chunks.join("").length * 1.7);
      const widths = chunks.map((c) => c.length * size * 0.5 + 24);
      const total = widths.reduce((s, w) => s + w, 0) + (chunks.length - 1) * 18;
      let x = (W - total) / 2;
      const tiles = chunks.map((c, i) => {
        const w = widths[i];
        const box = svgEl("rect", { x, y: 90, width: w, height: size + 22, rx: 12, class: "chunk-box ink" }, svg);
        box.style.animationDelay = `${i * 200}ms`;
        const t = label(svg, x + w / 2, 90 + size + 4, c, "chunk-text ink", size);
        t.style.animationDelay = `${i * 200}ms`;
        const tile = { box, x, w };
        x += w + 18;
        return tile;
      });
      let done = 0;
      return {
        svg, maxStep: chunks.length, solve: chunks.join(""),
        title: "Say it in pieces",
        async go(step) {
          // Sound it out: each chunk lights up and gets underlined as you say it.
          while (done < step) {
            const t = tiles[done++];
            t.box.classList.add("said");
            stroke(svg, `M${t.x + 6} ${130 + size} L${t.x + t.w - 6} ${130 + size}`, "underline", 350);
            await wait(STEP_MS);
          }
        },
        reveal(ans) { writeResult(svg, `${chunks.join(" · ")} = ${ans}`); },
      };
    },
  };

  const sameNumber = (ans, solve) => {
    if (typeof solve === "number") return Number(String(ans).trim()) === solve;
    if (/^\d+\/\d+$/.test(solve)) {
      const m = String(ans).match(/(\d+)\s*(?:\/|out of)\s*(\d+)/i);
      return Boolean(m) && `${m[1]}/${m[2]}` === solve;
    }
    return String(ans).toLowerCase().replace(/[^a-z]/g, "") === String(solve).toLowerCase().replace(/[^a-z]/g, "");
  };

  // ---- Non-math cards ----

  function feelings(a) {
    const valid = (Array.isArray(a.choices) ? a.choices.slice(0, 3) : [])
      .map((c) => ({ feeling: Doodles.feelings.includes(c?.feeling) ? c.feeling : null, label: text(c?.label, 20) }))
      .filter((c) => c.feeling && c.label);
    if (valid.length < 2) return `feelings needs 2 or 3 choices, each with a feeling (${Doodles.feelings.join(", ")}) and a label`;
    const row = el("div", "choices");
    const buttons = valid.map((c, i) => {
      const btn = el("button", "choice ink");
      btn.style.animationDelay = `${i * 180}ms`;
      btn.innerHTML = Doodles.svg(Doodles.feeling(c.feeling), 96);
      btn.append(el("span", "choice-label", c.label));
      btn.addEventListener("click", () => {
        if (pick(i)) onChoice(`I feel ${c.label.toLowerCase()}.`);
      });
      row.append(btn);
      return btn;
    });
    let picked = -1;
    // Circle the choice in marker and fade the rest, so the child sees their answer land. A later
    // pick moves the circle, so a child can change their mind.
    function pick(i) {
      if (picked === i) return false;
      picked = i;
      buttons.forEach((b, j) => {
        b.querySelector(".ring")?.remove();
        b.classList.toggle("picked", j === i);
        b.classList.toggle("faded", j !== i);
      });
      const ring = document.createElementNS(NS, "svg");
      ring.setAttribute("viewBox", "0 0 100 100");
      ring.setAttribute("preserveAspectRatio", "none");
      ring.classList.add("ring");
      stroke(ring, "M50 4 C 82 2 98 26 96 52 C 94 82 70 97 46 96 C 18 95 3 74 4 48 C 5 22 24 5 54 6", "ring-stroke", 520);
      buttons[i].append(ring);
      return true;
    }
    return {
      title: text(a.title, 60) || "How does it feel?",
      nodes: [row, el("p", "hint", "Say it or tap it")],
      // A spoken answer counts as much as a tap: match it to a choice's word. "Not sad" doesn't
      // count for sad, and when they name more than one, the last one they said wins.
      heard(said) {
        const words = said.toLowerCase();
        const esc = (w) => w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        let best = -1, at = -1;
        valid.forEach((c, i) => {
          for (const m of words.matchAll(new RegExp(`\\b(${esc(c.label)}|${c.feeling})\\b`, "g"))) {
            if (/(\bnot|\bno|\bnever|n't)\W+(\w+\W+)?$/.test(words.slice(0, m.index))) continue; // "not sad", "don't feel sad"
            if (m.index > at) { at = m.index; best = i; }
          }
        });
        if (best >= 0) pick(best);
      },
    };
  }

  function tinySteps(a) {
    const steps = (Array.isArray(a.steps) ? a.steps : []).map((s) => text(s, 60)).filter(Boolean).slice(0, 3);
    if (!steps.length) return "tiny_steps needs 1 to 3 steps";
    const list = el("ol", "steps");
    const rows = steps.map((s, i) => {
      const li = el("li", "step ink");
      li.style.animationDelay = `${i * 220}ms`;
      const box = document.createElementNS(NS, "svg");
      box.setAttribute("viewBox", "0 0 30 30");
      box.classList.add("box");
      svgEl("rect", { x: 3, y: 3, width: 24, height: 24, rx: 5, class: "box-outline" }, box);
      li.append(box, el("span", "", s));
      list.append(li);
      return { li, box };
    });
    let done = 0;
    return {
      key: JSON.stringify(steps),
      title: text(a.title, 60) || "Tiny steps",
      nodes: [list],
      async go(n) {
        while (done < Math.min(n, steps.length)) {
          const r = rows[done++];
          stroke(r.box, "M8 15 L13 21 L23 8", "check", 350);
          r.li.classList.add("done");
          await wait(STEP_MS / 1.5);
        }
      },
    };
  }

  // The picture for the brain fact Paws shares with a star. A problem that was just solved keeps the
  // board until its finished line has had a moment on screen.
  // Models sometimes send a fact's name loosely ("Starting Hill", "starting_hill"), so match on the words.
  const FACT_WORDS = [
    ["sticky-notes", /sticky/], ["starting-hill", /start/], ["growing-boss", /boss|grow/], ["wiggle", /wiggl|mov/],
    ["name-it", /name|shrink/], ["brain-trails", /trail|habit/], ["busy-brain-strengths", /strength|curious|great at/],
    ["splash", /splash|dopamine|want/],
  ];
  const factName = (v) => {
    const s = String(v ?? "").trim().toLowerCase().replace(/[\s_]+/g, "-");
    if (Object.hasOwn(BRAIN_FACTS, s)) return s;
    return FACT_WORDS.find(([, re]) => re.test(s))?.[0] ?? null;
  };

  async function brainFact(raw) {
    if (String(raw ?? "").trim().toLowerCase() === "none") return null;
    const fact = factName(raw);
    if (!fact) return `brain_fact must be one of: ${Object.keys(BRAIN_FACTS).join(", ")}, or none`;
    if (waitsForKid("brain_fact")) { waiting.push(() => brainFact(raw)); return null; }
    const img = el("img", "brain-img ink");
    img.src = `brain/${fact}.png`;
    img.alt = BRAIN_FACTS[fact];
    const was = current, solving = current?.finishing;
    if (solving) await solving.then(() => wait(2500));
    if (current !== was && current !== null) return null; // Paws already drew the next thing; don't paint over it
    current = { kind: "brain_fact", finished: true, heard: 0 };
    show("", [img]); // the picture carries its own heading
    return null;
  }

  // ---- Drawing and updating ----

  function show(heading, nodes) {
    if (current) current.thisTurn = true;
    title.textContent = heading;
    body.replaceChildren(...nodes);
    board.classList.remove("blank", "board-in");
    void board.offsetWidth; // restart the entrance for every new drawing
    board.classList.add("board-in");
  }

  function clear() {
    current = null;
    waiting.length = 0;
    board.classList.add("blank");
    title.textContent = "";
    body.replaceChildren(el("p", "board-empty", "Paws draws here"));
  }

  const CORE = {
    groups: ["groups", "per_group", "item"], share: ["total", "groups", "item"], add: ["a", "b", "item"],
    take_away: ["a", "b", "item"], number_line: ["start", "jump", "jumps"], fraction: ["parts", "shaded"], word_chunks: ["chunks"],
  };

  // Models sometimes leave out kind, so read it from a field only one picture uses. Plus and minus
  // share their fields, so those still need kind.
  const KIND_FROM = [["chunks", "word_chunks"], ["choices", "feelings"], ["steps", "tiny_steps"], ["per_group", "groups"],
    ["total", "share"], ["jump", "number_line"], ["parts", "fraction"], ["brain_fact", "brain_fact"]];

  // A new picture keeps the board for the rest of Paws's turn. Paws often sends two pictures in one turn
  // (a star with a brain fact, then the checklist), and the second would wipe the first while Paws is still
  // talking about it, so a different picture waits for the kid's next sentence. Same for every picture.
  const waiting = [];
  const waitsForKid = (kind) => Boolean(current?.thisTurn) && kind !== current.kind;

  // Returns null when drawn, or an error string the page sends back as the tool result.
  function draw(args) {
    const kind = args.kind || KIND_FROM.find(([field]) => args[field] != null)?.[1];
    if (kind !== "clear" && waitsForKid(kind)) { waiting.push(() => draw(args)); return null; }
    const error = drawKind({ ...args, kind });
    // A brain fact is over once Paws moves on, so a drawing that fails doesn't leave it on the board.
    if (error && current?.kind === "brain_fact") clear();
    return error;
  }

  function drawKind(args) {
    const kind = args.kind;
    if (kind === "clear") { clear(); return null; }

    // A brain fact can come back on its own, without a new star.
    if (kind === "brain_fact") {
      if (!factName(args.brain_fact)) return `brain_fact must be one of: ${Object.keys(BRAIN_FACTS).join(", ")}`;
      brainFact(args.brain_fact);
      return null;
    }

    if (kind === "feelings") {
      const card = feelings(args);
      if (typeof card === "string") return card;
      current = { kind, card };
      show(card.title, card.nodes);
      return null;
    }

    if (kind === "tiny_steps") {
      const card = tinySteps(args);
      if (typeof card === "string") return card;
      if (current?.kind !== kind || current.key !== card.key) {
        current = { kind, key: card.key, card };
        show(card.title, card.nodes);
      }
      current.card.go(int(args.done, 0, 3) ?? 0);
      return null;
    }

    if (!Object.hasOwn(scenes, kind)) return `kind must be one of: ${[...Object.keys(scenes), "feelings", "tiny_steps", "clear"].join(", ")}`;

    // Same picture again means "keep going", so animate forward instead of redrawing.
    const key = kind + JSON.stringify(CORE[kind].map((k) => int(args[k], -1e6, 1e6) ?? args[k]));
    if (current?.key !== key) {
      const scene = scenes[kind](args);
      if (typeof scene === "string") return scene;
      current = { kind, key, scene, revealed: false };
      const svg = scene.svg;
      // The title comes from the board's own numbers, so it can't state an equation the picture doesn't show.
      show(scene.title, [svg]);
      if (scene.defaultStep && int(args.step, 0, 1000) === null) scene.go(scene.defaultStep);
    }
    const { scene } = current;

    if (args.answer !== undefined && args.answer !== null && args.answer !== "") {
      if (!sameNumber(args.answer, scene.solve)) {
        return "That is not the answer to this picture, so nothing was written. Only send answer after the child says the right one.";
      }
      if (!current.revealed) {
        current.revealed = true;
        // Finish the work on screen first, then write what we arrived at.
        const solved = current;
        current.finishing = scene.go(scene.maxStep).then(() => {
          scene.reveal(String(args.answer).trim());
          Object.assign(solved, { finished: true, heard: 0 });
        });
      }
      return null;
    }

    const step = Math.min(int(args.step, 0, 1000) ?? 0, scene.maxStep);
    scene.go(step);
    return null;
  }

  // Whatever the child just said out loud.
  // A brain fact or a solved problem is done once the kid has moved on: after their next two sentences
  // the board clears, so it isn't left up behind a new topic. Unfinished work stays until Paws draws again.
  const MOVED_ON = 2;
  function childSpoke(said) {
    if (current?.kind === "feelings" && typeof said === "string") current.card.heard(said);
    if (current) current.thisTurn = false;
    if (waiting.length) {
      waiting.splice(0).forEach((next) => next());
      if (current) current.thisTurn = false; // the kid has spoken, so Paws's next turn starts fresh
      return;
    }
    if (current?.finished && ++current.heard >= MOVED_ON) clear();
  }

  clear();

  return { draw, clear, brainFact, childSpoke, onChoice: (fn) => (onChoice = fn) };
})();
