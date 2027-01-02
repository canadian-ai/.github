import { expect, test } from "bun:test";
import { demoFor, entries, type Entry, find, KINDS, previewFor, previewUrl, problems, STATUSES } from "../lib/catalogue";
import { homeData, projectData } from "../lib/structured-data";
import { copy, kinds, paths, statuses } from "../lib/copy";
import schema from "../public/catalogue.schema.json";
import manifest from "../public/catalogue.json";
import { FRENCH } from "../components/paper-plane/french";
import sitemap from "../app/sitemap";
import { STEPS } from "../components/paper-plane/crew";
import { guideFor, projectGuides } from "../lib/project-guides";
import { llmsText } from "../lib/llms";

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
  const sound = find("directory")!;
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

test("the packages, Bloodclip and Blood Sigil are public, with a source, a licence, documents and an install command", () => {
  const open = "https://github.com/canadian-ai/open";
  for (const slug of ["open-sound", "open-voice", "open-motion", "open-mcp", "open-verify", "open-demo", "open-theme", "blood-sigil"]) {
    const entry = find(slug)!;
    expect(entry).toMatchObject({ status: "available", source: open, licence: "MIT" });
    expect(entry.docs).toStartWith(`${open}/`);
    expect(entry.install).toStartWith(`git clone ${open} && `);
  }
  expect(find("bloodclip")).toMatchObject({ status: "available", source: "https://github.com/canadian-ai/bloodclip", licence: "MIT", docs: "https://github.com/canadian-ai/bloodclip#readme" });
  // An experiment stays one when its source is public.
  expect(find("blood-sigil")).toMatchObject({ kind: "experiment" });
  expect(find("blood-sigil")!.note!.en).toStartWith("Experimental");
  expect(entries.filter(({ status }) => status === "in-review")).toEqual([]);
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

test("developer guides exist only for public projects and never carry private commands", () => {
  for (const [slug, guide] of Object.entries(projectGuides)) {
    const entry = find(slug);
    expect(entry, slug).toBeDefined();
    expect(entry!.status, slug).toBe("available");
    expect(entry!.source, slug).not.toBeNull();
    if (guide.requirements) expect(guide.requirements.en && guide.requirements.fr).toBeTruthy();
    if (guide.example) expect(guide.example.code.trim().length).toBeGreaterThan(10);
  }
  expect(guideFor("bloodtts")).not.toBeNull();
  expect(guideFor("girl")?.contribute).toBe("https://github.com/canadian-ai/girl/blob/master/CONTRIBUTING.md");
  expect(guideFor("open-sound")).toBeNull();
  expect(guideFor("bloodclip")).toBeNull();
});

test("llms.txt lists the public catalogue, stable URLs and no private repository links", () => {
  const text = llmsText();
  expect(text).toContain("# Canadian AI Open");
  expect(text).toContain("https://open.canadian-ai.ca/catalogue.json");
  expect(text).toContain("https://open.canadian-ai.ca/projects/bloodtts");
  expect(text).toContain("https://open.canadian-ai.ca/fr/projets/bloodtts");
  expect(text).toContain("go install github.com/canadian-ai/girl/cmd/girl@latest");
  for (const entry of entries.filter(({ status }) => status !== "available")) {
    expect(text).toContain(`### ${entry.name} (${entry.status})`);
  }
  // Public since 2027-01-02. The two projects that are still planned have no repository to link to.
  expect(text).toContain("Source: https://github.com/canadian-ai/open\n");
  expect(text).toContain("Source: https://github.com/canadian-ai/bloodclip\n");
  expect(text).not.toContain("https://github.com/canadian-ai/directory");
  expect(text).not.toContain("https://github.com/canadian-ai/open-staging");
  expect(text).not.toContain("Source: null");
  expect(text).not.toContain("Install: `null`");
});

test("project pages link only to public docs, source and star lists", () => {
  for (const entry of entries.filter(({ status }) => status === "available")) {
    expect(entry.source).toMatch(/^https:\/\/github\.com\/canadian-ai\/[\w.-]+$/);
    expect(projectData(entry, "en").codeRepository).toBe(entry.source);
  }
  for (const entry of entries.filter(({ status }) => status !== "available")) {
    expect(entry.source).toBeNull();
    expect(entry.install).toBeNull();
    expect(projectData(entry, "en")).not.toHaveProperty("codeRepository");
  }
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
