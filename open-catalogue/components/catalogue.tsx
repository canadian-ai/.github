"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "@vercel/analytics";
import { ArrowUpRight, ChevronRight, Github, Search, X } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { demoFor, entries, type Entry, type Kind, KINDS, type Lang, previewFor, type Status, STATUSES } from "@/lib/catalogue";
import { copy, kinds, paths, statuses } from "@/lib/copy";

const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const words = (entry: Entry, lang: Lang) => plain([entry.name, entry.slug, entry.summary[lang], entry.useCase[lang], entry.licence, kinds[entry.kind].title[lang], ...entry.stack].join(" "));

/** Every project, in three groups. A row that opens its page on a phone; a card with its links on a larger screen. */
export function Catalogue({ lang }: { lang: Lang }) {
  const t = copy[lang];
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status | "all">("all");
  const [kind, setKind] = useState<Kind | "all">("all");
  const visible = useMemo(() => {
    const terms = plain(query).split(/\s+/).filter(Boolean);
    return entries.filter((entry) => (status === "all" || entry.status === status) && (kind === "all" || entry.kind === kind) && terms.every((term) => words(entry, lang).includes(term)));
  }, [kind, lang, query, status]);
  const filtered = query !== "" || status !== "all" || kind !== "all";
  const clearAll = () => { setQuery(""); setStatus("all"); setKind("all"); };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) return;
      event.preventDefault();
      search.current?.focus();
      search.current?.select();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  return (
    <section id="projects" aria-labelledby="projects-title" className="scroll-mt-20 border-t pb-16 pt-8 md:pb-24 md:pt-12">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 id="projects-title" className="font-serif text-3xl tracking-tight sm:text-4xl">{t.projects}</h2>
        <p role="status" aria-live="polite" aria-atomic="true" className="text-sm tabular-nums text-muted-foreground">{t.count(visible.length)}</p>
      </div>
      <div className="mb-8 grid gap-3">
        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={search}
            id="project-search"
            aria-label={t.search}
            aria-controls="project-groups"
            aria-describedby="project-search-hint"
            aria-keyshortcuts="/"
            type="search"
            autoComplete="off"
            spellCheck={false}
            className="h-11 rounded-none pl-10 pr-11 text-base [&::-webkit-search-cancel-button]:hidden"
            placeholder={t.search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && query) {
                event.preventDefault();
                setQuery("");
              }
            }}
          />
          {query ? (
            <Button aria-label={t.clear} variant="ghost" size="icon" className="absolute right-0 top-0 size-11" onClick={() => setQuery("")}><X /></Button>
          ) : (
            <kbd aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 border bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground sm:block">/</kbd>
          )}
          <span id="project-search-hint" className="sr-only">{t.searchHint}. {t.searchClearHint}.</span>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
          <div role="group" aria-label={t.filter} className="flex flex-wrap gap-2">
            {(["all", ...STATUSES] as const).map((key) => (
              <Button key={key} size="xl" className="min-h-11 min-w-11 flex-none px-3 text-sm sm:px-4" variant={status === key ? "default" : "outline"} aria-pressed={status === key} onClick={() => setStatus(key)}>
                {key === "all" ? t.allStatuses : statuses[key].label[lang]}
              </Button>
            ))}
          </div>
          <div role="group" aria-label={t.types} className="flex flex-wrap gap-2">
            {(["all", ...KINDS] as const).map((key) => (
              <Button key={key} size="xl" className="min-h-11 min-w-11 flex-none px-3 text-sm sm:px-4" variant={kind === key ? "default" : "outline"} aria-pressed={kind === key} onClick={() => setKind(key)}>
                {key === "all" ? t.allTypes : kinds[key].title[lang]}
              </Button>
            ))}
          </div>
          {filtered && (
            <Button variant="ghost" size="sm" className="min-h-11 justify-self-start px-2 text-sm text-muted-foreground" onClick={clearAll}>{t.clearFilters}</Button>
          )}
        </div>
      </div>

      <div id="project-groups">
        {KINDS.map((groupKind) => {
          const group = visible.filter((entry) => entry.kind === groupKind);
          if (group.length === 0) return null;
          return (
            <div key={groupKind} className="mt-10 first-of-type:mt-0">
              <h3 className="text-xl font-semibold tracking-tight">{kinds[groupKind].title[lang]}</h3>
              <p className="mb-4 mt-1 text-sm text-muted-foreground">{kinds[groupKind].about[lang]}</p>
              <ul className="-mx-5 border-y sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-3 sm:border-0 lg:grid-cols-3">
                {group.map((entry) => <Item key={entry.slug} entry={entry} lang={lang} />)}
              </ul>
            </div>
          );
        })}
      </div>
      {visible.length === 0 && (
        <Card className="rounded-none border-dashed py-12 text-center shadow-none">
          <CardHeader><CardTitle>{t.none}</CardTitle><CardDescription>{t.noneHint}</CardDescription></CardHeader>
          <CardFooter className="justify-center"><Button variant="outline" className="min-h-11" onClick={clearAll}>{t.reset}</Button></CardFooter>
        </Card>
      )}
    </section>
  );
}

function Item({ entry, lang }: { entry: Entry; lang: Lang }) {
  const t = copy[lang];
  const preview = previewFor(entry, lang);
  return (
    <li className="relative border-b last:border-b-0 active:bg-muted sm:flex sm:border sm:transition-colors sm:last:border-b sm:hover:border-[var(--cai-color-border-neutral-medium)] sm:active:bg-transparent">
      <div className="flex min-w-0 flex-1 flex-col px-5 py-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <h4 className="text-lg font-semibold leading-snug tracking-tight sm:text-xl">
            {/* The whole row or card opens the project's page; the links below sit above this one. */}
            <a className="underline-offset-4 after:absolute after:inset-0 hover:underline" href={paths.project(entry.slug)[lang]} onClick={() => track("project_open", { slug: entry.slug, kind: entry.kind, status: entry.status, lang, surface: "catalogue" })}>{entry.name}</a>
          </h4>
          <span className="flex flex-none items-center gap-1 pt-0.5"><StatusBadge status={entry.status} lang={lang} /><ChevronRight aria-hidden="true" className="-mr-1 size-4 text-muted-foreground sm:hidden" /></span>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground max-sm:line-clamp-2 sm:mt-2">{entry.summary[lang]}</p>
        <div className="mt-auto hidden items-center justify-between gap-2 pt-5 sm:flex">
          <span className="relative flex gap-1">
            {entry.source && <Button variant="outline" size="sm" className="min-h-11" asChild><a aria-label={`${t.source}: ${entry.name}`} href={entry.source} onClick={() => track("github_referral", { slug: entry.slug, lang, destination: "source", surface: "card" })}><Github />{t.source}</a></Button>}
            {entry.demo && <Button variant={entry.source ? "ghost" : "outline"} size="sm" className="min-h-11" asChild><a aria-label={`${t.demo}: ${entry.name}`} href={preview ? `${paths.project(entry.slug)[lang]}#preview` : demoFor(entry, lang)!} onClick={() => track("project_demo_open", { slug: entry.slug, lang, destination: preview ? "preview" : "demo", surface: "card" })}>{t.demo}{!preview && <ArrowUpRight className="size-3.5" />}</a></Button>}
          </span>
          {entry.status === "available" && <span className="text-xs text-muted-foreground">{entry.licence ?? t.noLicence}</span>}
        </div>
      </div>
    </li>
  );
}
