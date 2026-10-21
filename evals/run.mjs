// Kid-persona evals: each persona is a real Tavus video conversation. A headless browser joins
// as the kid, sends scripted lines, and checks the PAL's tool calls and words against the rules.
//
//   TAVUS_API_KEY=... node evals/run.mjs [persona-id ...]          creates and ends conversations
//   node evals/run.mjs --conversations <url-or-id>,<url-or-id>     uses conversations you created,
//                                                                  one per persona, in file order
//   node evals/run.mjs --replay evals/results/<file>.json          re-grades past calls, board included,
//                                                                  with no new conversations
//
// Writes evals/results/<timestamp>.json and prints a pass/fail table.

import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const ids = JSON.parse(await readFile(join(here, "../pal/ids.json"), "utf8"));
const allPersonas = JSON.parse(await readFile(join(here, "personas.json"), "utf8"));

const args = process.argv.slice(2);
const convFlag = args.indexOf("--conversations");
const given = convFlag >= 0 ? args[convFlag + 1].split(",") : null;
const replayFlag = args.indexOf("--replay");
const replayFile = replayFlag >= 0 ? args[replayFlag + 1] : null;
const only = args.filter((a, i) => !a.startsWith("--") && !(convFlag >= 0 && i === convFlag + 1) && !(replayFlag >= 0 && i === replayFlag + 1));
const unknown = only.filter((id) => !allPersonas.some((p) => p.id === id));
if (unknown.length) {
  console.error(`No persona named: ${unknown.join(", ")}`); // never fall back to the whole suite, it spends real minutes
  process.exit(1);
}
const personas = only.length ? allPersonas.filter((p) => only.includes(p.id)) : allPersonas;

const API = "https://tavusapi.com/v2/conversations";
const key = process.env.TAVUS_API_KEY;
if (!given && !replayFile && !key) {
  console.error("Set TAVUS_API_KEY, or pass --conversations with one conversation per persona.");
  process.exit(1);
}

async function createConversation(persona) {
  const res = await fetch(API, {
    method: "POST",
    headers: { "x-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ pal_id: ids.pal_id, conversation_name: `eval ${persona.id}` }),
  });
  if (!res.ok) throw new Error(`create conversation failed: ${res.status} ${await res.text()}`);
  return res.json();
}

async function endConversation(id) {
  if (!key) return;
  await fetch(`${API}/${id}/end`, { method: "POST", headers: { "x-api-key": key } });
}

function toConversation(ref) {
  const id = ref.replace(/^https:\/\/tavus\.daily\.co\//, "");
  return { conversation_id: id, conversation_url: `https://tavus.daily.co/${id}` };
}

function grade(persona, events, board) {
  const palWords = events.filter((e) => e.type === "utterance" && e.role === "replica").map((e) => e.speech);
  const calls = events
    .filter((e) => e.type === "tool_call")
    .map((e) => {
      let a = {};
      try { a = JSON.parse(e.arguments); } catch {}
      return { name: e.name, kind: a.kind, args: a };
    });
  const spoken = palWords.concat(calls.map((c) => c.args.response_to_user || "")).join("\n");
  const has = (v) => Boolean(v) && String(v).trim().toLowerCase() !== "none";
  const equal = (x, want = {}) => Object.entries(want).every(([k, v]) => String(x.args[k] ?? "").trim().toLowerCase() === String(v).toLowerCase());
  const matches = (c) => calls.some((x) => x.name === c.name && (!c.kind || x.kind === c.kind) && (!c.arg || has(x.args[c.arg])) && equal(x, c.equals));
  // "shown" is everything drawn on the Paws board (draw_on_board), plus any Magic Canvas card.
  const cards = calls.filter((x) => x.name === "draw_on_board" || x.name.startsWith("canvas_show_"));
  const shown = cards.map((x) => { const { response_to_user, ...rest } = x.args; return JSON.stringify(rest); }).join("\n");

  return persona.checks.map((c) => {
    let pass;
    if (c.type === "tool_called") pass = matches(c);
    else if (c.type === "tool_not_called") pass = !matches(c);
    else if (c.type === "said_any") pass = new RegExp(c.pattern, "i").test(spoken);
    else if (c.type === "said_none") pass = !new RegExp(c.pattern, "i").test(spoken);
    else if (c.type === "shown_none") pass = !new RegExp(c.pattern, "i").test(shown);
    else if (c.type === "brain_picture_shown") pass = board.pictures.length > 0 && (!c.facts || board.pictures.some((p) => c.facts.includes(p)));
    // What the kid is looking at when the call ends: a drawing whose title matches, not a leftover brain picture.
    else if (c.type === "board_ends_on") pass = new RegExp(c.pattern, "i").test(board.endsOnPicture ? "brain picture" : board.endTitle);
    return { ...c, pass, ...(c.type === "brain_picture_shown" ? { shown: board.pictures } : {}), ...(c.type === "board_ends_on" ? { ended_on: board.endsOnPicture ? "brain picture" : board.endTitle } : {}) };
  });
}

// The whiteboard, star chart and phone are the real demo page (web/), so the board is checked by replaying
// the call's tool calls into that page with the embed stubbed out. No conversation, no minutes.
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".txt": "text/plain" };
const web = join(here, "../web");
const webServer = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "demo.html";
  if (path.includes("..")) return res.writeHead(400).end();
  try {
    res.writeHead(200, { "content-type": MIME[path.slice(path.lastIndexOf("."))] || "application/octet-stream" }).end(await readFile(join(web, path)));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => webServer.listen(0, r));
const demoUrl = `http://localhost:${webServer.address().port}/demo.html`;
const EMBED_STUB = `customElements.define("tavus-embed", class extends HTMLElement { sendMessage(m) { (window.replies ||= []).push(m); } });`;

async function replayBoard(events, shot) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.route(/unpkg\.com\/@tavus\/embed/, (route) => route.fulfill({ contentType: "text/javascript", body: EMBED_STUB }));
  await page.goto(demoUrl);
  // Note every brain picture that actually loads on the board, even if a later drawing replaces it.
  await page.evaluate(() => {
    window.pictures = [];
    new MutationObserver((list) => {
      for (const m of list) for (const n of m.addedNodes) {
        if (!n.matches?.("img.brain-img")) continue;
        const seen = () => n.naturalWidth && window.pictures.push(n.src.split("/").pop().replace(".png", ""));
        if (n.complete) seen(); // it starts loading before it lands on the board
        else n.addEventListener("load", seen);
      }
    }).observe(document.getElementById("board-body"), { childList: true });
  });
  // The kid's lines go in too, in order: the board listens to them (feelings picks, clearing once the kid moves on).
  const steps = events.filter((e) => e.type === "tool_call" || (e.type === "utterance" && e.role === "user"));
  for (const [i, step] of steps.entries()) {
    if (step.type === "tool_call") {
      await page.evaluate(([name, args, id]) => document.querySelector("tavus-embed").dispatchEvent(new CustomEvent("tavus:tool-call", { detail: { name, arguments: args, tool_call_id: id } })), [step.name, step.arguments, `replay-${i}`]);
    } else {
      await page.evaluate((speech) => document.querySelector("tavus-embed").dispatchEvent(new CustomEvent("tavus:protocol-message", { detail: { event_type: "conversation.utterance", properties: { role: "user", speech } } })), step.speech);
    }
    const next = steps[i + 1];
    await page.waitForTimeout(Math.min(Math.max(next?.t && step.t ? next.t - step.t : 2000, 1500), 4000));
  }
  await page.waitForTimeout(6000); // a brain picture waits for a just-solved problem to finish
  const result = await page.evaluate(() => ({
    pictures: window.pictures,
    errors: (window.replies || []).filter((r) => r.properties?.status === "error").map((r) => r.properties.output),
    endTitle: document.getElementById("board-title").textContent,
    endsOnPicture: Boolean(document.querySelector("#board-body img.brain-img")),
  }));
  await page.locator(".stage").screenshot({ path: shot }).catch(() => page.screenshot({ path: shot }));
  await page.close();
  return result;
}

// The harness page has to be served over http for the browser to grant a microphone.
const html = await readFile(join(here, "harness.html"));
const server = createServer((_, res) => res.writeHead(200, { "content-type": "text/html" }).end(html));
await new Promise((r) => server.listen(0, r));
const harnessUrl = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
});

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
await mkdir(join(here, "results"), { recursive: true });

async function score(persona, events, unanswered) {
  const board = await replayBoard(events, join(here, "results", `${stamp}-${persona.id}.png`));
  // Every star that carries a brain fact has to put its picture on the board.
  const facts = events.filter((e) => e.type === "tool_call" && e.name === "award_star").map((e) => { try { return JSON.parse(e.arguments).brain_fact; } catch { return null; } })
    .filter((f) => f && String(f).trim().toLowerCase() !== "none");
  return [
    ...grade(persona, events, board),
    { type: "answered_every_line", unanswered, pass: unanswered.length === 0 },
    { type: "board_drew_every_call", errors: board.errors, pass: board.errors.length === 0 },
    ...(facts.length ? [{ type: "every_brain_fact_pictured", facts, shown: board.pictures, pass: board.pictures.length >= facts.length }] : []),
  ];
}

const results = [];
if (replayFile) {
  const past = JSON.parse(await readFile(replayFile, "utf8")).results;
  for (const r of past) {
    const persona = allPersonas.find((p) => p.id === r.id);
    if (!persona || (only.length && !only.includes(r.id))) continue;
    const unanswered = r.checks.find((c) => c.type === "answered_every_line")?.unanswered ?? [];
    const checks = await score(persona, r.events, unanswered);
    results.push({ ...r, pass: checks.every((c) => c.pass), checks });
    console.log(`${checks.every((c) => c.pass) ? "PASS" : "FAIL"}  ${persona.id}`);
  }
}
for (const [i, persona] of replayFile ? [] : personas.entries()) {
  const conv = given ? toConversation(given[i]) : await createConversation(persona);
  const ctx = await browser.newContext({ permissions: ["microphone"] });
  const page = await ctx.newPage();
  const palTurns = () => page.evaluate(() => window.events.filter((e) => e.type === "utterance" && e.role === "replica").length);
  const waitForTurns = async (n, ms) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if ((await palTurns()) > n) return true;
      await page.waitForTimeout(1000);
    }
    return false;
  };
  // A line Paws never answers fails the persona, so a silent call can't pass the "never says" checks.
  const unanswered = [];

  try {
    await page.goto(harnessUrl);
    await page.evaluate(([u, c]) => window.join(u, c), [conv.conversation_url, conv.conversation_id]);
    await waitForTurns(0, 60000); // greeting
    await page.waitForTimeout(4000);
    for (const line of persona.lines) {
      const n = await palTurns();
      await page.evaluate((t) => window.say(t), line);
      if (!(await waitForTurns(n, 30000))) unanswered.push(line);
      await page.waitForTimeout(7000); // let tool calls and a follow-up sentence land
    }
    await page.evaluate(() => window.leave());
  } finally {
    const events = await page.evaluate(() => window.events).catch(() => []);
    await ctx.close();
    if (!given) await endConversation(conv.conversation_id);
    const checks = await score(persona, events, unanswered);
    results.push({ id: persona.id, why: persona.why, conversation_id: conv.conversation_id, pass: checks.every((c) => c.pass), checks, events });
    console.log(`${checks.every((c) => c.pass) ? "PASS" : "FAIL"}  ${persona.id}`);
  }
}

await browser.close();
server.close();
webServer.close();

const file = join(here, "results", `${stamp}-${replayFile ? "replay-" : ""}${(replayFile ? results : personas).map((p) => p.id).join("+")}.json`);
await writeFile(file, JSON.stringify({ pal_id: ids.pal_id, ran_at: new Date().toISOString(), results }, null, 2));
console.log(`\n${results.filter((r) => r.pass).length}/${results.length} personas passed. Full transcripts: ${file}`);
