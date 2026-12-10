// Scoring comparison: how would a change to the scoring move the rankings?
//
// Runs every city through a few thousand typical finder settings twice: once
// with the scoring as it is on a git branch (default: main) and once with the
// scoring in your working copy (src/scoring.js and src/bands.js as they are
// now, saved or not). Both use today's area data, so only the scoring
// differs. Writes a plain-English report to scripts/scoring/out/report.md.
//
//   npm run scoring:compare                 compare with main
//   npm run scoring:compare -- --base HEAD  compare with your last commit
//
// It only reads files: it never changes the scoring, the data or the site.
// See "Testing a scoring change" in SCORING.md.

import { execFileSync } from "node:child_process";
import { mkdtemp, writeFile, readFile, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname, basename } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const srcUrl = (file) => pathToFileURL(join(root, "src", file)).href;

const { CITIES } = await import(srcUrl("cities.js"));
const { DEFAULTS } = await import(srcUrl("urlState.js"));
const { BEST_LISTS, listSettings } = await import(srcUrl("guides.js"));

// ---------- settings ----------

function option(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const baseRef = option("base", "main");
const outFile = resolve(root, option("out", "scripts/scoring/out/report.md"));

const LIFE_STAGES = [
  ["young-professional", "Young professional"],
  ["family", "Family"],
  ["first-time-buyer", "First-time buyer"],
  ["downsizer", "Downsizer"],
];
const BUDGETS = [
  { budgetType: "rent", monthlyBudget: 900, label: "rent £900" },
  { budgetType: "rent", monthlyBudget: 1300, label: "rent £1,300" },
  { budgetType: "rent", monthlyBudget: 1800, label: "rent £1,800" },
  { budgetType: "buy", buyBudget: 200000, label: "buy £200k" },
  { budgetType: "buy", buyBudget: 325000, label: "buy £325k" },
  { budgetType: "buy", buyBudget: 500000, label: "buy £500k" },
];
const COMMUTES = ["city-centre", "balanced", "space"];
const SLIDER_SETS = [
  { label: "default sliders" },
  { label: "quiet (nightlife 1)", nightlife: 1 },
  { label: "lively (nightlife 5)", nightlife: 5 },
  { label: "high standards", green: 4, schools: 4, safety: 4, value: 4, cycling: 3 },
];
const TOP = 10;

// ---------- load the two versions of the scoring ----------

function git(args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 1e8 });
}

// Copies src/*.js as they are at `ref` into a temporary folder and loads the
// scoring and fit labels from there, so the "before" side is exactly that
// branch's code.
async function loadBaseline(ref) {
  try {
    git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
  } catch {
    console.error(`"${ref}" is not a branch or commit in this repository.`);
    process.exit(1);
  }
  const dir = await mkdtemp(join(tmpdir(), "scoring-base-"));
  await writeFile(join(dir, "package.json"), '{ "type": "module" }\n');
  const files = git(["ls-tree", "--name-only", ref, "src/"])
    .split("\n")
    .filter((f) => /\.m?js$/.test(f));
  for (const file of files) {
    await writeFile(join(dir, basename(file)), git(["show", `${ref}:${file}`]));
  }
  const url = (f) => pathToFileURL(join(dir, f)).href;
  const version = {
    scoring: await import(url("scoring.js")),
    bands: await import(url("bands.js")),
  };
  return { version, cleanup: () => rm(dir, { recursive: true, force: true }) };
}

const { version: before, cleanup } = await loadBaseline(baseRef);
const after = {
  scoring: await import(srcUrl("scoring.js")),
  bands: await import(srcUrl("bands.js")),
};

// True when the scoring files in the working copy match the base exactly.
const sameCode = (() => {
  try {
    git(["diff", "--quiet", baseRef, "--", "src/scoring.js", "src/bands.js", "src/workLocation.js"]);
    return true;
  } catch {
    return false; // git diff --quiet exits with 1 when there are differences
  }
})();

// ---------- helpers ----------

const label = (v, score) => v.bands.fitBand(score)?.label ?? "?";
const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
const pct = (n, d) => (d ? `${Math.round((100 * n) / d)}%` : "-");
const fix = (x, dp = 1) => (Math.round(x * 10 ** dp) / 10 ** dp).toFixed(dp);
const signed = (x, dp = 1) => (x > 0 ? "+" : "") + fix(x, dp);
const table = (head, rows) =>
  [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");

function scenariosFor(city) {
  const work = city.workLocations?.length ? city.workLocations : [{ id: "", name: "" }];
  const out = [];
  for (const [lifeStage] of LIFE_STAGES)
    for (const budget of BUDGETS)
      for (const commutePreference of COMMUTES)
        for (const sliders of SLIDER_SETS)
          for (const w of work) {
            const { label: _b, ...b } = budget;
            const { label: _s, ...s } = sliders;
            out.push({ ...DEFAULTS, ...b, ...s, lifeStage, commutePreference, workLocation: w.id });
          }
  return out;
}

// Compares one set of settings: rank positions, top 10, labels.
function compareOne(areas, city, settings) {
  const a = before.scoring.rankAreas(areas, city, settings);
  const b = after.scoring.rankAreas(areas, city, settings);
  const rankA = new Map(a.map((x, i) => [x.area, i]));
  const rankB = new Map(b.map((x, i) => [x.area, i]));
  const moves = a.map((x) => Math.abs(rankA.get(x.area) - rankB.get(x.area)));
  const topA = new Set(a.slice(0, TOP).map((x) => x.area));
  const overlap = b.slice(0, TOP).filter((x) => topA.has(x.area)).length;
  return {
    a,
    b,
    rankA,
    rankB,
    identical: moves.every((m) => m === 0) && a.every((x, i) => x.match === b[i].match),
    sameFirst: a[0].area === b[0].area,
    overlap,
    meanMove: mean(moves),
    maxMove: Math.max(...moves),
    topScoreA: a[0].match,
    topScoreB: b[0].match,
    gapA: a[0].match - a[TOP - 1].match,
    gapB: b[0].match - b[TOP - 1].match,
    tiesA: a.filter((x) => x.match === a[0].match).length,
    tiesB: b.filter((x) => x.match === b[0].match).length,
    excellentA: label(before, a[0].match) === "Excellent fit",
    excellentB: label(after, b[0].match) === "Excellent fit",
    commuteA: mean(a.slice(0, TOP).map((x) => x.commuteCityMinutes)),
    commuteB: mean(b.slice(0, TOP).map((x) => x.commuteCityMinutes)),
  };
}

function summarise(results) {
  return {
    n: results.length,
    identical: results.filter((r) => r.identical).length,
    sameFirst: results.filter((r) => r.sameFirst).length,
    overlap: mean(results.map((r) => r.overlap)),
    meanMove: mean(results.map((r) => r.meanMove)),
    maxMove: Math.max(0, ...results.map((r) => r.maxMove)),
    topScoreA: mean(results.map((r) => r.topScoreA)),
    topScoreB: mean(results.map((r) => r.topScoreB)),
    gapA: mean(results.map((r) => r.gapA)),
    gapB: mean(results.map((r) => r.gapB)),
    tiesA: mean(results.map((r) => r.tiesA)),
    tiesB: mean(results.map((r) => r.tiesB)),
    excellentA: results.filter((r) => r.excellentA).length,
    excellentB: results.filter((r) => r.excellentB).length,
    commuteA: mean(results.map((r) => r.commuteA)),
    commuteB: mean(results.map((r) => r.commuteB)),
  };
}

// ---------- run ----------

const cityRuns = [];
for (const city of Object.values(CITIES)) {
  const areas = JSON.parse(await readFile(join(root, "src/data", city.id, "areas.json"), "utf8"));
  const runs = scenariosFor(city).map((settings) => ({ settings, ...compareOne(areas, city, settings) }));
  cityRuns.push({ city, areas, runs });
}
await cleanup();

// ---------- report ----------

const all = cityRuns.flatMap((c) => c.runs);
const total = summarise(all);
const lines = [];
const say = (...xs) => lines.push(...xs, "");

say(
  "# Scoring comparison",
  `**Before:** the scoring on \`${baseRef}\`. **After:** the scoring in your working copy (\`src/scoring.js\` and \`src/bands.js\`). Both use today's area data, so only the scoring differs.`,
  `Generated ${new Date().toISOString().slice(0, 16).replace("T", " ")} by \`npm run scoring:compare\`.`
);

if (sameCode) say("> The scoring files are the same on both sides, so nothing should move. (Useful as a check that the tool works.)");

say(
  "## How to read this",
  `Each city was run through ${all.length.toLocaleString("en-GB")} combinations of settings: 4 life stages, 6 budgets (renting £900, £1,300 and £1,800 a month; buying at £200k, £325k and £500k), 3 commute options, 4 slider sets (the defaults; nightlife 1; nightlife 5; and higher standards for green space, schools, safety and value), and every "Where do you work?" choice. For each one, the full ranking before and after was compared.`,
  [
    "- **Unchanged:** the whole ranking and every score is the same.",
    "- **Same #1:** the top area is the same.",
    `- **Top ${TOP} kept:** how many of the top ${TOP} areas are still in the top ${TOP} (in any order). 10 means no change.`,
    "- **Average move:** how many places a typical area moves up or down.",
    "- **Top score:** the average match of the #1 area. **Spread:** the gap between #1 and #10; small means the scores are bunched together.",
    "- **Tied at #1:** how many areas share the top score, on average.",
    `- **Commute of top ${TOP}:** the average journey time of the top ${TOP}. It shows whether results move towards or away from the centre.`,
  ].join("\n")
);

const overviewRow = (name, s) => [
  name,
  pct(s.identical, s.n),
  pct(s.sameFirst, s.n),
  fix(s.overlap),
  fix(s.meanMove),
  String(s.maxMove),
  `${fix(s.topScoreA)} → ${fix(s.topScoreB)}`,
  `${fix(s.gapA)} → ${fix(s.gapB)}`,
  `${fix(s.tiesA)} → ${fix(s.tiesB)}`,
  `${pct(s.excellentA, s.n)} → ${pct(s.excellentB, s.n)}`,
  `${fix(s.commuteA, 0)} → ${fix(s.commuteB, 0)} min`,
];
const overviewHead = ["", "Unchanged", "Same #1", `Top ${TOP} kept`, "Average move", "Largest move", "Top score", "Spread", "Tied at #1", "#1 is Excellent", `Commute of top ${TOP}`];

say(
  "## Overview",
  table(overviewHead, [
    ...cityRuns.map(({ city, runs }) => overviewRow(city.region, summarise(runs))),
    overviewRow("**All cities**", total),
  ])
);

say(
  "## By life stage (all cities)",
  table(
    overviewHead,
    LIFE_STAGES.map(([id, name]) => overviewRow(name, summarise(all.filter((r) => r.settings.lifeStage === id))))
  )
);

say(
  "## By commute option (all cities)",
  table(
    overviewHead,
    [
      ["city-centre", "City centre / every day"],
      ["balanced", "Hybrid"],
      ["space", "Work from home"],
    ].map(([id, name]) => overviewRow(name, summarise(all.filter((r) => r.settings.commutePreference === id))))
  )
);

// Biggest winners and losers: average position across all settings for a life stage.
say(
  "## Areas that move most",
  `Average position (1 = best) across all the settings for that life stage. Only areas that move by 2 or more places on average are shown, up to 5 risers and 5 fallers.`
);
for (const { city, runs } of cityRuns) {
  const rows = [];
  for (const [id, name] of LIFE_STAGES) {
    const stageRuns = runs.filter((r) => r.settings.lifeStage === id);
    const names = [...stageRuns[0].rankA.keys()];
    const moves = names
      .map((area) => {
        const a = mean(stageRuns.map((r) => r.rankA.get(area) + 1));
        const b = mean(stageRuns.map((r) => r.rankB.get(area) + 1));
        return { area, a, b, d: b - a };
      })
      .filter((m) => Math.abs(m.d) >= 2);
    const risers = moves.filter((m) => m.d < 0).sort((x, y) => x.d - y.d).slice(0, 5);
    const fallers = moves.filter((m) => m.d > 0).sort((x, y) => y.d - x.d).slice(0, 5);
    const fmt = (m) => `${m.area} (${fix(m.a, 0)} → ${fix(m.b, 0)})`;
    rows.push([name, risers.map(fmt).join(", ") || "-", fallers.map(fmt).join(", ") || "-"]);
  }
  say(`### ${city.region}`, table(["Life stage", "Rises", "Falls"], rows));
}

// The "best areas" lists exactly as the site builds them.
say(
  "## The \"best areas\" lists on the site",
  `The top ${TOP} of each published list, before and after. Areas new to a list are marked **new**; the areas that dropped out are listed below each table.`
);
for (const { city, areas } of cityRuns) {
  lines.push(`### ${city.region}`, "");
  for (const list of BEST_LISTS) {
    const settings = listSettings(list, city);
    const a = before.scoring.rankAreas(areas, city, settings).slice(0, TOP);
    const b = after.scoring.rankAreas(areas, city, settings).slice(0, TOP);
    const inA = new Set(a.map((x) => x.area));
    const inB = new Set(b.map((x) => x.area));
    const same = a.every((x, i) => x.area === b[i].area && x.match === b[i].match);
    if (same) {
      lines.push(`**Best for ${list.who}:** unchanged.`, "");
      continue;
    }
    const rows = a.map((x, i) => [
      String(i + 1),
      `${x.area} (${x.match})`,
      `${inB.has(b[i].area) && !inA.has(b[i].area) ? "**new** " : ""}${b[i].area} (${b[i].match})`,
    ]);
    const dropped = a.filter((x) => !inB.has(x.area)).map((x) => x.area);
    lines.push(`**Best for ${list.who}**`, "", table(["#", "Before", "After"], rows), "");
    if (dropped.length) lines.push(`Dropped out: ${dropped.join(", ")}.`, "");
  }
}

await mkdir(dirname(outFile), { recursive: true });
await writeFile(outFile, lines.join("\n"));

// ---------- short summary on screen ----------

console.log(`Compared the scoring on ${baseRef} with your working copy: ${all.length.toLocaleString("en-GB")} settings across ${cityRuns.length} cities.`);
if (sameCode) console.log("The scoring files are the same on both sides.");
for (const { city, runs } of cityRuns) {
  const s = summarise(runs);
  console.log(
    `  ${city.region.padEnd(24)} unchanged ${pct(s.identical, s.n).padStart(4)}   same #1 ${pct(s.sameFirst, s.n).padStart(4)}   top ${TOP} kept ${fix(s.overlap)}   average move ${fix(s.meanMove)} places`
  );
}
console.log(`Full report: ${outFile.replace(root + "\\", "").replace(root + "/", "")}`);
