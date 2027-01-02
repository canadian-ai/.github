import { expect, test } from "bun:test";
import { demoFor, entries, type Entry, find, KINDS, previewFor, previewUrl, problems, STATUSES } from "../lib/catalogue";
import { homeData, projectData } from "../lib/structured-data";
import { copy, kinds, paths, statuses } from "../lib/copy";
import schema from "../public/catalogue.schema.json";
import manifest from "../public/catalogue.json";
import { FRENCH } from "../components/paper-plane/french";
import sitemap from "../app/sitemap";
import { STEPS } from "../components/paper-plane/crew";

const shape = schema.properties.entries.items;

test("every entry has the shape the schema describes", () => {
  expect(Object.keys(manifest).sort()).toEqual(["$schema", ...schema.required].sort());
  for (const entry of entries) {
    expect(Object.keys(entry).sort()).toEqual([...shape.required].sort());
    expect(entry.slug).toMatch(new RegExp(shape.properties.slug.pattern));
    expect(shape.properties.kind.enum).toContain(entry.kind);
    expect(shape.properties.status.enum).toContain(entry.status);
    for (const text of [entry.summary, entry.useCase, ...(entry.note ? [entry.note] : [])]) {
      expect(text.en.length).toBeGreaterThan(20);
      expect(text.fr.length).toBeGreaterThan(20);
      expect(text.fr).not.toBe(text.en);
    }
    for (const link of [entry.source, entry.demo, entry.docs]) if (link !== null) expect(link).toMatch(/^https:\/\//);
    if (entry.updated !== null) expect(entry.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  }
  expect(shape.properties.kind.enum.toSorted()).toEqual(KINDS.toSorted());
  expect(shape.properties.status.enum.toSorted()).toEqual(STATUSES.toSorted());
});

test("the facts agree with each other", () => {
  expect(problems(entries)).toEqual([]);
});

test("a private project cannot be given a source link, a licence or an install command by mistake", () => {
  const sound = find("open-sound")!;
  const says = (change: Partial<Entry>) => problems([{ ...sound, ...change }]).length;
  expect(says({})).toBe(0);
  expect(says({ source: "https://github.com/canadian-ai/open" })).toBe(1);
  expect(says({ licence: "MIT" })).toBe(1);
  expect(says({ install: "bun add @canadian-ai/open-sound" })).toBe(1);
  expect(says({ docs: "https://github.com/canadian-ai/open#readme" })).toBe(1);
  expect(says({ status: "available" })).toBe(1);
  expect(says({ updated: "2999-01-01" })).toBe(1);
  expect(problems([sound, sound]).length).toBe(2);
});

test("what was asked to be listed is listed, with an honest status", () => {
  expect(find("bloodtts")).toMatchObject({ kind: "standalone", status: "available", licence: "MIT", source: "https://github.com/canadian-ai/bloodtts" });
  expect(find("directory")).toMatchObject({ name: "Canadian AI Directory", kind: "standalone", status: "planned", source: null });
  expect(find("directory")!.summary.en).toBe("An open-source, bilingual platform for discovering local businesses, managing listings and supporting independent communities.");
  for (const slug of ["open-motion", "open-sound", "open-voice", "open-mcp", "open-verify", "open-demo", "open-theme"]) expect(find(slug)).toMatchObject({ kind: "package" });
  for (const slug of ["blood-sigil", "bloodwind"]) expect(find(slug)).toMatchObject({ kind: "experiment" });
  expect(find("midday")).toBeUndefined();
});

test("both languages have every text, and every page has both addresses", () => {
  expect(Object.keys(copy.fr)).toEqual(Object.keys(copy.en));
  for (const text of [...KINDS.flatMap((kind) => [kinds[kind].title, kinds[kind].about]), ...STATUSES.flatMap((status) => [statuses[status].label, statuses[status].about])]) expect(text.en && text.fr).toBeTruthy();
  expect(paths.project("bloodtts")).toEqual({ en: "/projects/bloodtts", fr: "/fr/projets/bloodtts" });
  expect(STEPS.map((step) => step.text).filter((text) => !FRENCH[text])).toEqual([]);
});

test("a project with a preview shows it in the page's language", () => {
  const shown = entries.filter((entry) => previewFor(entry, "en")).map((entry) => entry.slug);
  expect(shown.sort()).toEqual(["open-demo", "open-motion", "open-sound", "open-theme", "open-voice"]);
  expect(previewFor(find("open-sound")!, "fr")).toBe("https://brand.canadian-ai.ca/open-preview/fr/sound");
  expect(demoFor(find("directory")!, "fr")).toBe("https://directory.canadian-ai.ca/fr");
  expect(previewFor(find("directory")!, "en")).toBeNull();
});

test("the booking demo has a page in each language, in the sitemap, and frames the preview in that language", () => {
  expect(previewUrl("booking", "fr")).toBe("https://brand.canadian-ai.ca/open-preview/fr/booking");
  const urls = sitemap().map(({ url }) => url);
  for (const path of Object.values(paths.booking)) expect(urls).toContain(`https://open.canadian-ai.ca${path}`);
});

test("search engines are told only what the page says", () => {
  expect(projectData(find("bloodtts")!, "fr")).toMatchObject({ codeRepository: "https://github.com/canadian-ai/bloodtts", license: "https://spdx.org/licenses/MIT.html", url: "https://open.canadian-ai.ca/fr/projets/bloodtts" });
  for (const entry of entries.filter(({ status }) => status !== "available")) {
    const data = projectData(entry, "en");
    expect(data).not.toHaveProperty("codeRepository");
    expect(data).not.toHaveProperty("license");
  }
  expect(homeData("en").mainEntity.itemListElement).toHaveLength(entries.length);
});
