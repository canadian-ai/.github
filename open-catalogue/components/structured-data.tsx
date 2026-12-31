import { demoFor, entries, type Entry, type Lang } from "@/lib/catalogue";
import { copy, localeOf, paths } from "@/lib/copy";

const SITE = "https://open.canadian-ai.ca";
const publisher = { "@type": "Organization", name: "Canadian AI Solutions", url: "https://canadian-ai.ca" };

/** What a search engine reads about one project. Only facts the page shows: no source or licence before they are public. */
export const projectData = (entry: Entry, lang: Lang) => ({
  "@context": "https://schema.org",
  "@type": "SoftwareSourceCode",
  name: entry.name,
  description: entry.summary[lang],
  url: SITE + paths.project(entry.slug)[lang],
  inLanguage: localeOf(lang),
  publisher,
  ...(entry.stack.length ? { programmingLanguage: entry.stack } : {}),
  ...(entry.source ? { codeRepository: entry.source } : {}),
  ...(entry.source && entry.licence ? { license: `https://spdx.org/licenses/${entry.licence}.html` } : {}),
  ...(entry.updated ? { dateModified: entry.updated } : {}),
  ...(entry.demo ? { targetProduct: { "@type": "WebApplication", name: entry.name, url: demoFor(entry, lang) } } : {}),
});

export const homeData = (lang: Lang) => ({
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: copy[lang].title,
  description: copy[lang].description,
  url: SITE + paths.home[lang],
  inLanguage: localeOf(lang),
  publisher,
  mainEntity: { "@type": "ItemList", itemListElement: entries.map((entry, index) => ({ "@type": "ListItem", position: index + 1, name: entry.name, url: SITE + paths.project(entry.slug)[lang] })) },
});

export const StructuredData = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
