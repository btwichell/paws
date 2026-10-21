// Publishes the PAL in this folder to Tavus, so the repo is the source of truth and PAL Maker is
// only where it runs. Config calls only: no conversations, no minutes.
//
//   npm run push                 shows what differs from the live PAL and changes nothing
//   npm run push -- --apply      sends those differences
//   npm run push -- --recrawl    asks Tavus to re-read the knowledge documents
//
// Covers the system prompt, greeting, face, conversation settings, attached tools, documents and
// guardrails (pal/), plus each tool's definition (pal/tools/) and each guardrail's prompt
// (pal/guardrails.json). The documents are crawled from the deployed site (web/kb/*.txt), so
// deploy the site before --recrawl. Needs TAVUS_API_KEY, in the shell or in a .env file.

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const read = async (name) => readFile(join(here, name), "utf8");
const ids = JSON.parse(await read("ids.json"));
const settings = JSON.parse(await read("settings.json"));
const prompt = await read("system-prompt.md");
const guardrails = JSON.parse(await read("guardrails.json"));
const tools = await Promise.all(Object.keys(ids.tools).map(async (name) => JSON.parse(await read(`tools/${name}.json`))));

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const recrawl = args.includes("--recrawl");

const API = "https://tavusapi.com/v2";
const key = process.env.TAVUS_API_KEY;
if (!key) {
  console.error("Set TAVUS_API_KEY in the shell or in a .env file at the repo root.");
  process.exit(1);
}

async function api(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "x-api-key": key, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(`${method} ${path} failed: ${res.status} ${text}`);
    err.status = res.status;
    err.body = text;
    throw err;
  }
  return text ? JSON.parse(text) : null;
}

// Key order never counts as a difference.
function canon(value) {
  if (Array.isArray(value)) return value.map(canon);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((k) => [k, canon(value[k])]));
  }
  return value;
}
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const sameSet = (a = [], b = []) => same([...a].sort(), [...b].sort());

// Line-level diff for long text, so a prompt change reads as the lines that moved.
function lineDiff(before = "", after = "") {
  const a = before.split("\n");
  const b = after.split("\n");
  const lcs = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const out = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i++;
      j++;
    } else if (j < b.length && (i === a.length || lcs[i][j + 1] >= lcs[i + 1][j])) {
      out.push(`    + ${b[j++]}`);
    } else {
      out.push(`    - ${a[i++]}`);
    }
  }
  return out.join("\n");
}

function show(label, before, after) {
  console.log(`\n~ ${label}`);
  if (typeof before === "string" && typeof after === "string") console.log(lineDiff(before, after));
  else console.log(`    live: ${JSON.stringify(before)}\n    repo: ${JSON.stringify(after)}`);
}

const pending = []; // { label, send }

// The PAL itself: one JSON Patch with every field that differs.
const pal = await api("GET", `/pals/${ids.pal_id}`);
const want = {
  system_prompt: prompt,
  greeting: settings.greeting,
  pal_name: settings.pal_name,
  default_face_id: ids.face_id,
};
const ops = [];
for (const [field, value] of Object.entries(want)) {
  if (pal[field] !== value) {
    show(`PAL ${field}`, pal[field], value);
    ops.push({ op: field in pal ? "replace" : "add", path: `/${field}`, value });
  }
}
const lists = {
  tool_ids: Object.values(ids.tools),
  document_ids: Object.values(ids.documents),
  guardrail_ids: guardrails.map((g) => g.guardrail_id),
};
for (const [field, value] of Object.entries(lists)) {
  if (!sameSet(pal[field], value)) {
    show(`PAL ${field}`, pal[field], value);
    ops.push({ op: field in pal ? "replace" : "add", path: `/${field}`, value });
  }
}
const flow = pal.layers?.conversational_flow ?? {};
for (const [field, value] of Object.entries(settings.conversational_flow)) {
  if (flow[field] !== value) {
    show(`PAL conversational_flow.${field}`, flow[field], value);
    ops.push({ op: field in flow ? "replace" : "add", path: `/layers/conversational_flow/${field}`, value });
  }
}
if (ops.length) pending.push({ label: `PAL ${ids.pal_id} (${ops.length} fields)`, send: () => api("PATCH", `/pals/${ids.pal_id}`, ops) });

// Tools take a partial object: only the fields that differ.
for (const tool of tools) {
  const live = await api("GET", `/tools/${tool.tool_id}`);
  const patch = {};
  for (const field of ["description", "parameters", "delivery", "on_call", "on_resolve"]) {
    if (!same(live[field], tool[field])) {
      show(`tool ${tool.name}.${field}`, live[field], tool[field]);
      patch[field] = tool[field];
    }
  }
  if (Object.keys(patch).length) pending.push({ label: `tool ${tool.name}`, send: () => api("PATCH", `/tools/${tool.tool_id}`, patch) });
}

// Guardrails take a JSON Patch, with the API's own field names.
for (const g of guardrails) {
  const live = await api("GET", `/guardrails/${g.guardrail_id}`);
  const gops = [];
  for (const [field, value] of [["guardrail_name", g.name], ["guardrail_prompt", g.prompt], ["modality", g.modality]]) {
    if (live[field] !== value) {
      show(`guardrail ${g.name}.${field}`, live[field], value);
      gops.push({ op: "replace", path: `/${field}`, value });
    }
  }
  if (gops.length) pending.push({ label: `guardrail ${g.name}`, send: () => api("PATCH", `/guardrails/${g.guardrail_id}`, gops) });
}

if (!pending.length) console.log("The live PAL matches the repo.");
else if (!apply) console.log(`\n${pending.length} to send. Run again with --apply to publish.`);
else {
  for (const { label, send } of pending) {
    try {
      await send();
      console.log(`sent  ${label}`);
    } catch (err) {
      // Unapplied PAL Maker edits come back as a 409. Never force over them: someone tuned the PAL
      // by hand, and that change belongs in the repo first.
      if (err.status === 409 && err.body.includes("maker_changes")) {
        console.error(`stopped at ${label}: PAL Maker has unapplied changes on this PAL. Copy them into the repo or discard them in PAL Maker, then push again.`);
      } else console.error(`stopped at ${label}: ${err.message}`);
      process.exit(1);
    }
  }
}

if (recrawl) {
  for (const [name, id] of Object.entries(ids.documents)) {
    try {
      await api("POST", `/documents/${id}/recrawl`);
      console.log(`recrawling  ${name}`);
    } catch (err) {
      // 409 = still processing, 429 = re-read less than an hour ago.
      console.error(`recrawl ${name}: ${err.message}`);
    }
  }
}
