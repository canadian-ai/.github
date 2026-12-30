/**
 * Compares public/catalogue.json with the world: `bun scripts/check-live.ts`.
 * Fails when a link does not open, when a repository is private, a fork or archived, when its licence is not the one
 * we state, or when a date is not a day somebody changed that repository. Reads public pages only.
 */
import { type Entry, entries } from "../lib/catalogue";

const token = process.env.GITHUB_TOKEN;
const github = async (path: string) => {
  const response = await fetch(`https://api.github.com/repos/canadian-ai/${path}`, { headers: { accept: "application/vnd.github+json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, signal: AbortSignal.timeout(20_000) });
  return { status: response.status, body: (await response.json()) as never };
};
type Repo = { private: boolean; fork: boolean; archived: boolean; license: { spdx_id: string } | null };

async function opens(url: string): Promise<string | null> {
  let last = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (compatible; canadian-ai-open catalogue check)" }, signal: AbortSignal.timeout(20_000) });
      await response.body?.cancel();
      if (response.ok) return null;
      last = `answers ${response.status}`;
    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
    }
  }
  return `${url} ${last}`;
}

async function check(entry: Entry): Promise<string[]> {
  const wrong = (await Promise.all([entry.source, entry.demo, entry.docs, ...(entry.install?.match(/https:\/\/\S+/g) ?? [])].filter((url) => url !== null).map(opens))).filter((problem) => problem !== null);
  if (entry.source) {
    const name = entry.source.split("/").at(-1)!;
    const { status, body } = await github(name);
    if (status !== 200) return [...wrong, `GitHub answers ${status} for ${name}`];
    const repo = body as Repo;
    if (repo.private) wrong.push("the repository is private");
    if (repo.fork) wrong.push("the repository is a fork of somebody else's work");
    if (repo.archived) wrong.push("the repository is archived");
    const licence = repo.license?.spdx_id ?? null;
    if (licence !== entry.licence) wrong.push(`the licence is ${licence ?? "missing"}, the catalogue says ${entry.licence ?? "none"}`);
    // A day either side: the catalogue gives the day in Canada, GitHub's times are UTC.
    const at = Date.parse(`${entry.updated}T00:00:00Z`);
    const day = 86_400_000;
    const commits = await github(`${name}/commits?per_page=1&since=${new Date(at - day).toISOString()}&until=${new Date(at + 2 * day).toISOString()}`);
    if (!Array.isArray(commits.body) || (commits.body as unknown[]).length === 0) wrong.push(`nothing changed around ${entry.updated}`);
  }
  return wrong;
}

const results = await Promise.all(entries.map(async (entry) => ({ entry, wrong: await check(entry) })));
for (const { entry, wrong } of results) console.log(`${wrong.length ? "✖" : "✓"} ${entry.slug} (${entry.status})${wrong.map((problem) => `\n    ${problem}`).join("")}`);
process.exit(results.some(({ wrong }) => wrong.length) ? 1 : 0);
