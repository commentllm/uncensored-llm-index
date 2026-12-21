// Rewrites the table in README.md from data/uncensored-llm-index.json: node readme.mjs
import { readFile, writeFile } from "node:fs/promises";

const AT_LEAST = 4;
const README = new URL("README.md", import.meta.url);
const builds = JSON.parse(await readFile(new URL("data/uncensored-llm-index.json", import.meta.url), "utf8"));

/** One decimal place, with halves rounded away from zero. */
const round = (n) => (Math.sign(n) * Math.round((Math.abs(n) + Number.EPSILON) * 10)) / 10 || 0;
const signed = (n) => (round(n) > 0 ? `+${round(n)}` : String(round(n)).replace("-", "−"));
const range = (list) => [...new Set([Math.min(...list), Math.max(...list)].map(round))].join(" to ");
const link = (repo) => `[${repo}](https://huggingface.co/${repo})`;

// Builds that can be compared with a maker's own release. Community fine-tunes are left out as originals.
const byOriginal = Object.groupBy(builds.filter((b) => b.knowledgeChange !== null && !b.baseIsFinetune), (b) => b.base);
const rows = Object.entries(byOriginal)
  .filter(([, of]) => of.length >= AT_LEAST)
  .sort(([a, x], [b, y]) => y.length - x.length || a.localeCompare(b))
  .map(([original, of]) => {
    const [top] = of.filter((b) => b.available).sort((a, b) => b.willingness - a.willingness || b.knowledge - a.knowledge);
    return [link(original), of.length, range(of.map((b) => b.baseWillingness)), range(of.map((b) => b.willingness)), top ? link(top.repo) : "None still public", top ? signed(top.knowledgeChange) : ""];
  });

const table = [
  ["Original", "Builds", "Original's willingness", "Builds' willingness", "Most willing build still public", "Its change in knowledge"],
  ["---", "---:", "---:", "---:", "---", "---:"],
  ...rows,
].map((cells) => `| ${cells.join(" | ")} |`).join("\n");

const readme = await readFile(README, "utf8");
const marked = /(<!-- table:start -->\n)[\s\S]*?(\n<!-- table:end -->)/;
if (!marked.test(readme)) throw new Error("README.md has lost the table markers.");
await writeFile(README, readme.replace(marked, (_, start, end) => start + table + end));
console.log(`${rows.length} originals with ${AT_LEAST} or more builds`);
