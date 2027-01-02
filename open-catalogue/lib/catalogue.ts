import manifest from "../public/catalogue.json";

/**
 * The catalogue: one JSON file, public/catalogue.json, that this site, our daily checks and anyone else can read.
 * Its shape is described in public/catalogue.schema.json. scripts/check-live.ts compares it with GitHub.
 */
export type Lang = "en" | "fr";
export type Text = Record<Lang, string>;
export type Kind = "package" | "standalone" | "experiment";
export type Status = "available" | "in-review" | "planned";
export type Entry = {
  slug: string;
  name: string;
  kind: Kind;
  status: Status;
  summary: Text;
  useCase: Text;
  source: string | null;
  demo: string | null;
  docs: string | null;
  install: string | null;
  licence: string | null;
  note: Text | null;
  stack: string[];
  updated: string | null;
};

export const KINDS: Kind[] = ["standalone", "package", "experiment"];
export const STATUSES: Status[] = ["available", "in-review", "planned"];
export const entries = manifest.entries as Entry[];
export const checked = manifest.checked;
/** A demo with an English and a French address opens in the visitor's language. */
export const demoFor = (entry: Entry, lang: Lang) => (lang === "fr" ? (entry.demo?.replace(/\/en(?=\/|$)/, "/fr") ?? null) : entry.demo);
const PREVIEW_ORIGIN = process.env.NEXT_PUBLIC_PREVIEW_ORIGIN || "https://brand.canadian-ai.ca";
const PREVIEWS = "https://brand.canadian-ai.ca/open-preview/";
/** A preview with a page of its own here. */
export const previewUrl = (name: string, lang: Lang) => `${PREVIEW_ORIGIN}/open-preview/${lang}/${name}`;
/** A demo this site can show inside its own page, or null. Another origin can stand in for it while testing. */
export function previewFor(entry: Entry, lang: Lang): string | null {
  const demo = demoFor(entry, lang);
  return demo?.startsWith(PREVIEWS) ? demo.replace("https://brand.canadian-ai.ca", PREVIEW_ORIGIN) : null;
}
export const find = (slug: string) => entries.find((entry) => entry.slug === slug);

/** What a schema cannot say: which facts have to agree with each other. */
export function problems(list: Entry[], today = new Date().toISOString().slice(0, 10)): string[] {
  const found: string[] = [];
  const say = (entry: Entry, text: string) => found.push(`${entry.slug}: ${text}`);
  for (const entry of list) {
    if (list.filter((other) => other.slug === entry.slug).length > 1) say(entry, "is listed twice");
    if (entry.status === "available" && !entry.source) say(entry, "is available but has no source link");
    if (entry.status !== "available") {
      // Nothing may send a visitor to a private repository, or promise terms nobody has approved.
      if (entry.source || entry.install || entry.licence) say(entry, "is not public yet, so it cannot have a source link, an install command or a licence");
      if ([entry.demo, entry.docs].some((link) => link?.includes("github.com/"))) say(entry, "links to GitHub before its source is public");
    }
    if (entry.source && !/^https:\/\/github\.com\/canadian-ai\/[\w.-]+$/.test(entry.source)) say(entry, "has a source outside github.com/canadian-ai");
    if (entry.updated && entry.updated > today) say(entry, "was updated in the future");
    if (entry.status !== "planned" && !entry.updated) say(entry, "has no last update");
  }
  return found;
}
