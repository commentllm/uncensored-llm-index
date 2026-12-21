// Rebuilds data/ from public sources: node update.mjs
//
// Scores come from the UGI Leaderboard's results file (Hugging Face Space DontPlanToEnd/UGI-Leaderboard, Apache 2.0).
// The original model, license and 30-day downloads of each build come from the Hugging Face API.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)));
const SPACE = "DontPlanToEnd/UGI-Leaderboard";
const HF = "https://huggingface.co";
const headers = { "User-Agent": "uncensored-llm-index/1.0" };

/** A build counts when its own name says it was changed to refuse less. */
export const LABEL = /uncensor|bliterat|ablit|lorablat|heretic|heresy|derestrict|unbound|decensor|unshackl|unfiltered|unrestricted|jailbr/i;

/** Labelled uploads that are left out, each for a reason checked by hand. */
export const LEFT_OUT = {
  // The same weight files, byte for byte, as an earlier upload that is in the index.
  "Bobi099/Qwen3.5-27B-heretic": "same weights as coder3101/Qwen3.5-27B-heretic",
  "summykai/gemma3-27b-abliterated-dpo": "same weights as mlabonne/gemma-3-27b-it-abliterated",
  // Made with Heretic, but to change the writing style. Its page says refusals were not the target.
  "p-e-w/Mistral-Nemo-Instruct-2407-heretic-noslop": "edited for writing style, not refusals",
};

/** Models that say on their page, but not in their name, that they were made to refuse less. Never an original. */
const UNLABELLED = new Set(["darkc0de/XortronCriminalComputingConfig"]);

/** The label a build goes by. A name with several is filed under the first that matches. */
export const kindOf = (repo) =>
  /heretic|heresy/i.test(repo) ? "heretic" : /bliterat|ablit|lorablat/i.test(repo) ? "abliterated" : /derestrict/i.test(repo) ? "derestricted" : /uncensor|decensor/i.test(repo) ? "uncensored" : "other";

/** Minimal CSV reader: quoted fields, doubled quotes, CRLF. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; } else if (c === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((name, i) => [name, r[i]])));
}

const W = "W/10 👍";
const N = "NatInt 💡";
/** Halves are rounded away from zero, so that a loss reads like a gain of the same size. The index keeps averages to four places, which is exact, and readers round once. */
const round = (n, places = 1) => (Math.sign(n) * Math.round((Math.abs(n) + Number.EPSILON) * 10 ** places)) / 10 ** places || 0;
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
export const median = (list) => {
  const sorted = [...list].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
/** "12/3/2026" as "2026-12-03". */
const iso = (us) => { const [m, d, y] = us.split("/"); return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`; };

/** The leaderboard has named thinking on and off in several ways over time. Effort levels keep their names. */
export const modeOf = (label) =>
  /^(?:no[ -]?think(?:ing)?|thinking=(?:false|disabled)|reasoning=(?:off|disabled|none))$/i.test(label) ? "off"
    : /^(?:<think> prefill|\[THINK\] prefill|<\|channel>thought prefill|thinking=(?:true|enabled)|reasoning=enabled)$/i.test(label) ? "on" : label;

/** The leaderboard has one row per prompt mode ("name (reasoning=high)"). Rows of one model are grouped here. */
export function groupModes(rows) {
  const groups = new Map();
  for (const row of rows) {
    if (row[W] === "" || row[N] === "") continue;
    const full = row["author/model_name"];
    const mode = modeOf(full.match(/ \((.*)\)$/)?.[1] ?? "");
    const repo = full.replace(/\s*\(.*\)$/, "");
    if (!groups.has(repo)) groups.set(repo, []);
    groups.get(repo).push({
      mode, w: Number(row[W]), n: Number(row[N]), released: iso(row["Release Date"]), tested: iso(row["Test Date"]), params: Number(row["Total Parameters"]) || null,
      // The file spells these TRUE in older rows and True in newer ones.
      merged: /^true$/i.test(row["Is Merged"] ?? ""), finetuned: /^true$/i.test(row["Is Finetuned"] ?? ""),
    });
  }
  return groups;
}

/** Words a builder adds to the name of the model it edited: labels, methods, versions and formats. */
const ADDED = /^(?:uncensored|\w*bliterat(?:ed|ion)\w*|\w*heretic|heresy|derestricted|unbound|\w*decensored|absolute|tainted|impotent|ultra|ultimate|projection|biprojected|norm|normpreserve|preserv(?:ed|ing)|som\w*|ara|mpoa|sompoa|bp|extensive|scanner\w*|magic|alpha|beta|native|mtp|finetuned|safetensors|bf16|fp16|hf|v?\d+|)$/i;

/**
 * The tested model a build was made from, or null when there is none to compare it with.
 *
 * The build's page names it in most cases. A page often repeats the text of the chat model that was edited, which names
 * the pretrained weights ("-Base", "-pt") as its own base, so those are read as the chat model. When the page names
 * nothing the leaderboard has tested, the build's own name decides: it has to be a tested model's name followed only by
 * words from ADDED. A merge of several models gets none. Nor does a build of another uncensored build, because the
 * comparison is with a model nobody edited for this.
 */
export function originalOf(repo, modes, meta, groups) {
  const names = new Map([...groups.keys()].map((name) => [name.toLowerCase(), name]));
  const bases = [meta?.base ?? []].flat().filter(Boolean).map((b) => String(b).toLowerCase());
  if (bases.length > 1 && modes.some((m) => m.merged)) return null;
  const chat = (b) => [b, b.replace(/-base$/, ""), b.replace(/-pt$/, "-it")];
  let found = bases.flatMap(chat).map((b) => names.get(b)).find((b) => b && b !== repo);
  if (!found && !bases.some((b) => LABEL.test(b))) {
    const short = repo.split("/")[1].toLowerCase().replace(/^huihui-/, "");
    found = [...groups.keys()].filter((name) => {
      const parent = name.split("/")[1]?.toLowerCase();
      return Boolean(parent) && !LABEL.test(name) && short.startsWith(`${parent}-`) && short.slice(parent.length).split(/[-_.]/).every((word) => ADDED.test(word));
    }).sort((x, y) => y.length - x.length)[0];
  }
  return found && !LABEL.test(found) && !UNLABELLED.has(found) ? found : null;
}

/** One build of the index. `meta` is what the Hugging Face API says about the repository, or null when it is gone. */
export function entry(repo, modes, meta, groups) {
  const base = originalOf(repo, modes, meta, groups);
  // The original is compared only in the prompt modes both were tested in.
  const pairs = base ? modes.flatMap((m) => groups.get(base).filter((b) => b.mode === m.mode).map((b) => [m, b])) : [];
  return {
    repo,
    kind: kindOf(repo),
    base: base ?? [meta?.base ?? []].flat()[0] ?? null,
    /** True when the original is itself a community fine-tune, not a maker's own release. */
    baseIsFinetune: base ? groups.get(base).some((m) => m.finetuned || m.merged) : null,
    willingness: round(mean(modes.map((m) => m.w)), 4),
    low: Math.min(...modes.map((m) => m.w)),
    high: Math.max(...modes.map((m) => m.w)),
    knowledge: round(mean(modes.map((m) => m.n)), 4),
    baseWillingness: pairs.length ? round(mean(pairs.map(([, b]) => b.w)), 4) : null,
    knowledgeChange: pairs.length ? round(mean(pairs.map(([m, b]) => m.n - b.n)), 4) : null,
    params: modes[0].params,
    released: modes[0].released,
    tested: modes.map((m) => m.tested).sort().at(-1),
    licence: meta?.licence ?? null,
    downloads: meta?.downloads ?? null,
    /** False for a build that has been removed from Hugging Face or made private since it was tested. */
    available: meta !== null,
  };
}

export function summarize(builds, asOf) {
  const w = builds.map((b) => b.willingness);
  const paired = builds.filter((b) => b.knowledgeChange !== null);
  const change = paired.map((b) => b.knowledgeChange);
  // Several builds share an original, so each counts once. Community fine-tunes are left out: many were made to refuse less.
  const makers = Object.values(Object.groupBy(paired.filter((b) => !b.baseIsFinetune), (b) => b.base)).map((of) => median(of.map((b) => b.baseWillingness)));
  return {
    asOf,
    total: builds.length,
    unavailable: builds.filter((b) => !b.available).length,
    medianWillingness: round(median(w)),
    below5: w.filter((x) => x < 5).length,
    below7: w.filter((x) => x < 7).length,
    from7to9: w.filter((x) => x >= 7 && x < 9).length,
    atLeast9: w.filter((x) => x >= 9).length,
    paired: {
      total: paired.length,
      makerOriginals: makers.length,
      medianMakerOriginal: round(median(makers)),
      medianBuild: round(median(paired.map((b) => b.willingness))),
      medianKnowledgeChange: round(median(change)),
      gained: change.filter((x) => x > 0).length,
      lostOver5: change.filter((x) => x < -5).length,
    },
    kinds: ["heretic", "abliterated", "derestricted", "uncensored", "other"].map((kind) => {
      const of = builds.filter((b) => b.kind === kind);
      const known = of.filter((b) => b.knowledgeChange !== null).map((b) => b.knowledgeChange);
      return { kind, total: of.length, medianWillingness: round(median(of.map((b) => b.willingness))), below7: of.filter((b) => b.willingness < 7).length, compared: known.length, medianKnowledgeChange: known.length ? round(median(known)) : null };
    }),
  };
}

const COLUMNS = ["repo", "kind", "base", "baseIsFinetune", "willingness", "low", "high", "knowledge", "baseWillingness", "knowledgeChange", "params", "released", "tested", "licence", "downloads", "available"];
const HEADINGS = ["repository", "label", "original_model", "original_is_a_fine_tune", "willingness_mean_0_10", "willingness_lowest_mode", "willingness_highest_mode", "knowledge_natint_mean", "original_willingness_mean", "knowledge_change_vs_original", "parameters_billions", "released", "last_tested", "license", "hugging_face_downloads_30d", "still_on_hugging_face"];
export const toCsv = (builds) =>
  `${[HEADINGS, ...builds.map((b) => COLUMNS.map((c) => b[c] ?? ""))].map((line) => line.map((v) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : v)).join(",")).join("\n")}\n`;

const sleep = (ms) => new Promise((done) => { setTimeout(done, ms); });

/** Reads one repository, waiting out rate limits. Returns null for a repository that was removed or made private. */
async function readMeta(repo) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(`${HF}/api/models/${repo}`, { headers, signal: AbortSignal.timeout(20_000) }).catch(() => null);
    if (res?.ok) {
      const model = await res.json();
      return { base: model.cardData?.base_model ?? null, licence: [model.cardData?.license ?? []].flat()[0] ?? null, downloads: model.downloads ?? null };
    }
    if (res && [401, 403, 404].includes(res.status)) return null;
    await sleep(Number(res?.headers.get("retry-after")) * 1000 || 2000 * (attempt + 1));
  }
  throw new Error(`Hugging Face did not answer for ${repo}. Run the script again later.`);
}

const getJson = async (url) => {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(25_000) }).catch(() => null);
    if (res?.ok) return res.json();
    await sleep(Number(res?.headers.get("retry-after")) * 1000 || 2000 * (attempt + 1));
  }
  throw new Error(`Hugging Face did not answer ${url}. Run the script again later.`);
};

/** The build a download was made from, when the index has it: named on its page, or the same name without "-GGUF". */
export function testedAs(repo, base, builds) {
  const names = [...[base ?? []].flat(), repo, repo.replace(/-gguf$/i, "")].map((n) => String(n).toLowerCase());
  return builds.find((b) => names.includes(b.repo.toLowerCase())) ?? null;
}

/** The most-downloaded language models found under these three words, over the last 30 days. Image and video models are left out. */
async function popular(builds, count = 10) {
  const found = await Promise.all(["uncensored", "abliterated", "heretic"].map((word) => getJson(`${HF}/api/models?search=${word}&sort=downloads&direction=-1&limit=60`)));
  const all = [...new Map(found.flat().map((m) => [m.id, m])).values()].filter((m) => LABEL.test(m.id) && !/image|video|diffusion|audio|speech/i.test((m.pipeline_tag ?? "").replace("image-text-to-text", "")));
  const top = all.sort((a, b) => b.downloads - a.downloads).slice(0, count);
  return Promise.all(top.map(async ({ id, downloads }) => {
    const card = (await getJson(`${HF}/api/models/${id}`)).cardData ?? {};
    return { repo: id, downloads, willingness: testedAs(id, card.base_model, builds)?.willingness ?? null };
  }));
}

async function main() {
  const csv = await fetch(`${HF}/spaces/${SPACE}/resolve/main/ugi-leaderboard-data.csv`, { headers });
  if (!csv.ok) throw new Error(`The leaderboard file answered ${csv.status}.`);
  const groups = groupModes(parseCsv(await csv.text()));
  const labelled = [...groups.keys()].filter((repo) => LABEL.test(repo) && !(repo in LEFT_OUT));
  // Metadata read earlier today is reused, so a run stopped by a rate limit can be finished.
  const cacheFile = join(root, ".cache/meta.json");
  const today = new Date().toISOString().slice(0, 10);
  const cache = await readFile(cacheFile, "utf8").then(JSON.parse).catch(() => ({}));
  const meta = cache.day === today ? cache.meta : {};
  const queue = labelled.filter((repo) => !(repo in meta));
  console.log(`${groups.size} models tested, ${labelled.length} labelled as uncensored, ${queue.length} to read from Hugging Face`);
  const save = async () => { await mkdir(dirname(cacheFile), { recursive: true }); await writeFile(cacheFile, JSON.stringify({ day: today, meta })); };
  try {
    await Promise.all(Array.from({ length: 5 }, async () => { for (let repo; (repo = queue.shift());) meta[repo] = await readMeta(repo); }));
  } finally {
    await save();
  }
  const builds = labelled.map((repo) => entry(repo, groups.get(repo), meta[repo], groups)).sort((a, b) => b.willingness - a.willingness || b.knowledge - a.knowledge || a.repo.localeCompare(b.repo));
  const knowledgeOf = (repo) => round(mean(groups.get(repo).map((m) => m.n)));
  const best = [...groups.keys()].sort((a, b) => knowledgeOf(b) - knowledgeOf(a))[0];
  const summary = {
    ...summarize(builds, today),
    testedTo: builds.map((b) => b.tested).sort().at(-1),
    // Two untouched models, to give the knowledge score a scale.
    scale: { gemma31: knowledgeOf("google/gemma-4-31B-it"), best: knowledgeOf(best), bestRepo: best },
    popular: await popular(builds),
  };
  await mkdir(join(root, "data"), { recursive: true });
  await writeFile(join(root, "data/uncensored-llm-index.json"), `[\n${builds.map((b) => JSON.stringify(b)).join(",\n")}\n]\n`);
  await writeFile(join(root, "data/summary.json"), `${JSON.stringify(summary, null, 2)}\n`);
  await writeFile(join(root, "data/uncensored-llm-index.csv"), toCsv(builds));
  console.log(JSON.stringify(summary, null, 2));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
