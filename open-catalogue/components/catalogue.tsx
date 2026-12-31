"use client";
import { useMemo, useState } from "react";
import { ArrowUpRight, ChevronRight, Github, Search, X } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { demoFor, entries, type Entry, KINDS, type Lang, previewFor, type Status, STATUSES } from "@/lib/catalogue";
import { copy, kinds, paths, statuses } from "@/lib/copy";

const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const words = (entry: Entry, lang: Lang) => plain([entry.name, entry.slug, entry.summary[lang], entry.useCase[lang], entry.licence, kinds[entry.kind].title[lang], ...entry.stack].join(" "));

/** Every project, in three groups. A row that opens its page on a phone; a card with its links on a larger screen. */
export function Catalogue({ lang }: { lang: Lang }) {
  const t = copy[lang];
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status | "all">("all");
  const visible = useMemo(() => {
    const terms = plain(query).split(/\s+/).filter(Boolean);
    return entries.filter((entry) => (status === "all" || entry.status === status) && terms.every((term) => words(entry, lang).includes(term)));
  }, [lang, query, status]);

  return (
    <section id="projects" aria-labelledby="projects-title" className="scroll-mt-20 border-t pb-16 pt-8 md:pb-24 md:pt-12">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 id="projects-title" className="font-serif text-3xl tracking-tight sm:text-4xl">{t.projects}</h2>
        <p role="status" className="text-sm tabular-nums text-muted-foreground">{t.count(visible.length)}</p>
      </div>
      <div className="mb-8 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label={t.search} type="search" className="h-11 rounded-none pl-10 pr-11 text-base [&::-webkit-search-cancel-button]:hidden" placeholder={t.search} value={query} onChange={(event) => setQuery(event.target.value)} />
          {query && <Button aria-label={t.clear} variant="ghost" size="icon" className="absolute right-0 top-0 size-11" onClick={() => setQuery("")}><X /></Button>}
        </div>
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:px-0" role="group" aria-label={t.filter}>
          {(["all", ...STATUSES] as const).map((key) => (
            <Button key={key} size="xl" className="flex-none px-3 text-sm sm:px-4" variant={status === key ? "default" : "outline"} aria-pressed={status === key} onClick={() => setStatus(key)}>
              {key === "all" ? t.all : statuses[key].label[lang]}
            </Button>
          ))}
        </div>
      </div>

      {KINDS.map((kind) => {
        const group = visible.filter((entry) => entry.kind === kind);
        if (group.length === 0) return null;
        return (
          <div key={kind} className="mt-10 first-of-type:mt-0">
            <h3 className="text-xl font-semibold tracking-tight">{kinds[kind].title[lang]}</h3>
            <p className="mb-4 mt-1 text-sm text-muted-foreground">{kinds[kind].about[lang]}</p>
            <ul className="-mx-5 border-y sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-3 sm:border-0 lg:grid-cols-3">
              {group.map((entry) => <Item key={entry.slug} entry={entry} lang={lang} />)}
            </ul>
          </div>
        );
      })}
      {visible.length === 0 && (
        <Card className="rounded-none border-dashed py-12 text-center shadow-none">
          <CardHeader><CardTitle>{t.none}</CardTitle><CardDescription>{t.noneHint}</CardDescription></CardHeader>
          <CardFooter className="justify-center"><Button variant="outline" className="h-11" onClick={() => { setStatus("all"); setQuery(""); }}>{t.reset}</Button></CardFooter>
        </Card>
      )}
    </section>
  );
}

function Item({ entry, lang }: { entry: Entry; lang: Lang }) {
  const t = copy[lang];
  return (
    <li className="relative border-b last:border-b-0 active:bg-muted sm:flex sm:border sm:transition-colors sm:last:border-b sm:hover:border-[var(--cai-color-border-neutral-medium)] sm:active:bg-transparent">
      <div className="flex min-w-0 flex-1 flex-col px-5 py-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <h4 className="text-lg font-semibold leading-snug tracking-tight sm:text-xl">
            {/* The whole row or card opens the project's page; the links below sit above this one. */}
            <a className="underline-offset-4 after:absolute after:inset-0 hover:underline" href={paths.project(entry.slug)[lang]}>{entry.name}</a>
          </h4>
          <span className="flex flex-none items-center gap-1 pt-0.5"><StatusBadge status={entry.status} lang={lang} /><ChevronRight aria-hidden="true" className="-mr-1 size-4 text-muted-foreground sm:hidden" /></span>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground max-sm:line-clamp-2 sm:mt-2">{entry.summary[lang]}</p>
        <div className="mt-auto hidden items-center justify-between gap-2 pt-5 sm:flex">
          <span className="relative flex gap-1">
            {entry.source && <Button variant="outline" size="sm" asChild><a aria-label={`${t.source}: ${entry.name}`} href={entry.source}><Github />{t.source}</a></Button>}
            {entry.demo && <Button variant={entry.source ? "ghost" : "outline"} size="sm" asChild><a aria-label={`${t.demo}: ${entry.name}`} href={previewFor(entry, lang) ? `${paths.project(entry.slug)[lang]}#preview` : demoFor(entry, lang)!}>{t.demo}{!previewFor(entry, lang) && <ArrowUpRight className="size-3.5" />}</a></Button>}
          </span>
          {entry.status === "available" && <span className="text-xs text-muted-foreground">{entry.licence ?? t.noLicence}</span>}
        </div>
      </div>
    </li>
  );
}
