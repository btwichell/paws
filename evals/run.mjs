// Kid-persona evals: each persona is a real Tavus video conversation. A headless browser joins
// as the kid, sends scripted lines, and checks the PAL's tool calls and words against the rules.
//
//   TAVUS_API_KEY=... node evals/run.mjs [persona-id ...]          creates and ends conversations
//   node evals/run.mjs --conversations <url-or-id>,<url-or-id>     uses conversations you created,
//                                                                  one per persona, in file order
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
const only = args.filter((a, i) => !a.startsWith("--") && !(convFlag >= 0 && i === convFlag + 1));
const unknown = only.filter((id) => !allPersonas.some((p) => p.id === id));
if (unknown.length) {
  console.error(`No persona named: ${unknown.join(", ")}`); // never fall back to the whole suite, it spends real minutes
  process.exit(1);
}
const personas = only.length ? allPersonas.filter((p) => only.includes(p.id)) : allPersonas;

const API = "https://tavusapi.com/v2/conversations";
const key = process.env.TAVUS_API_KEY;
if (!given && !key) {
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

function grade(persona, events) {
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
  const matches = (c) => calls.some((x) => x.name === c.name && (!c.kind || x.kind === c.kind) && (!c.arg || has(x.args[c.arg])));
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
    return { ...c, pass };
  });
}

// The harness page has to be served over http for the browser to grant a microphone.
const html = await readFile(join(here, "harness.html"));
const server = createServer((_, res) => res.writeHead(200, { "content-type": "text/html" }).end(html));
await new Promise((r) => server.listen(0, r));
const harnessUrl = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
});

const results = [];
for (const [i, persona] of personas.entries()) {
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
    const checks = [...grade(persona, events), { type: "answered_every_line", unanswered, pass: unanswered.length === 0 }];
    results.push({ id: persona.id, why: persona.why, conversation_id: conv.conversation_id, pass: checks.every((c) => c.pass), checks, events });
    console.log(`${checks.every((c) => c.pass) ? "PASS" : "FAIL"}  ${persona.id}`);
  }
}

await browser.close();
server.close();

await mkdir(join(here, "results"), { recursive: true });
const file = join(here, "results", `${new Date().toISOString().replace(/[:.]/g, "-")}-${personas.map((p) => p.id).join("+")}.json`);
await writeFile(file, JSON.stringify({ pal_id: ids.pal_id, ran_at: new Date().toISOString(), results }, null, 2));
console.log(`\n${results.filter((r) => r.pass).length}/${results.length} personas passed. Full transcripts: ${file}`);
