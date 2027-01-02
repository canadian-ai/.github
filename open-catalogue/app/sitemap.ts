import type { MetadataRoute } from "next";
import { entries } from "@/lib/catalogue";
import { paths } from "@/lib/copy";

const site = "https://open.canadian-ai.ca";

export default function sitemap(): MetadataRoute.Sitemap {
  return [paths.home, paths.booking, ...entries.map((entry) => paths.project(entry.slug))].flatMap((path) => {
    const languages = { en: site + path.en, fr: site + path.fr };
    return [languages.en, languages.fr].map((url) => ({ url, alternates: { languages } }));
  });
}
