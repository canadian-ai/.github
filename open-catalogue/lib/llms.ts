import { entries } from "./catalogue";
import { copy, paths, statuses } from "./copy";

export const LLMS_URL = "https://open.canadian-ai.ca/llms.txt";
const site = "https://open.canadian-ai.ca";

/** A concise, machine-readable guide for agents, derived from the same manifest as the pages. */
export function llmsText() {
  const lines = [
    "# Canadian AI Open",
    "",
    "> " + copy.en.description,
    "",
    "Catalogue JSON: " + site + "/catalogue.json",
    "Catalogue schema: " + site + "/catalogue.schema.json",
    "English: " + site + "/",
    "Français: " + site + "/fr",
    "",
    "## Projects",
    "",
  ];

  for (const entry of entries) {
    lines.push(`### ${entry.name} (${entry.status})`);
    lines.push(`URL: ${site}${paths.project(entry.slug).en}`);
    lines.push(`French URL: ${site}${paths.project(entry.slug).fr}`);
    lines.push(`Kind: ${entry.kind}`);
    lines.push(`Status: ${statuses[entry.status].label.en} — ${statuses[entry.status].about.en}`);
    lines.push(`Summary: ${entry.summary.en}`);
    lines.push(`Use case: ${entry.useCase.en}`);
    if (entry.install) lines.push(`Install: \`${entry.install}\``);
    if (entry.source) lines.push(`Source: ${entry.source}`);
    if (entry.docs) lines.push(`Docs: ${entry.docs}`);
    if (entry.demo) lines.push(`Demo: ${entry.demo}`);
    if (entry.licence && entry.status === "available") lines.push(`Licence: ${entry.licence}`);
    if (entry.stack.length > 0) lines.push(`Built with: ${entry.stack.join(", ")}`);
    if (entry.updated) lines.push(`Updated: ${entry.updated}`);
    if (entry.status !== "available") lines.push("This project's source, licence and install command are not public yet. Do not infer or link to a repository for it.");
    lines.push("");
  }

  return lines.join("\n");
}
