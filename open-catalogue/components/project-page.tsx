import type { Metadata } from "next";
import { ArrowDown, ArrowLeft, ArrowUpRight, BookOpen, Github } from "lucide-react";
import { CopyCommand } from "@/components/copy-command";
import { pageMetadata } from "@/components/document";
import { LivePreview } from "@/components/live-preview";
import { SiteFrame } from "@/components/site-frame";
import { StatusBadge } from "@/components/status-badge";
import { StructuredData } from "@/components/structured-data";
import { Button } from "@/components/ui/button";
import { demoFor, entries, type Entry, type Lang, previewFor } from "@/lib/catalogue";
import { copy, day, kinds, paths, statuses } from "@/lib/copy";
import { projectData } from "@/lib/structured-data";

export const projectMetadata = (lang: Lang, entry: Entry): Metadata => pageMetadata(lang, paths.project(entry.slug), `${entry.name} · Canadian AI Open`, entry.summary[lang], entry.slug);

export function ProjectPage({ lang, entry }: { lang: Lang; entry: Entry }) {
  const t = copy[lang];
  const preview = previewFor(entry, lang);
  const demo = preview ? null : demoFor(entry, lang);
  const command = entry.install ?? (entry.source ? `git clone ${entry.source}` : null);
  const others = entries.filter((other) => other.kind === entry.kind && other !== entry).slice(0, 4);
  const licence = entry.status !== "available" ? t.licenceLater : (entry.licence ?? t.licenceMissing);
  return (
    <SiteFrame lang={lang} path={paths.project(entry.slug)}>
      <main id="main" className="mx-auto max-w-7xl px-5 pb-16 sm:px-10 md:pb-24">
        <a className="-ml-1 mt-4 inline-flex min-h-11 items-center gap-2 px-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" href={`${paths.home[lang]}#projects`}>
          <ArrowLeft className="size-4" aria-hidden="true" />{t.back}
        </a>
        <div className="mt-4 grid gap-10 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
          <div className="min-w-0">
            <div className="flex items-center gap-3 text-sm text-muted-foreground"><StatusBadge status={entry.status} lang={lang} />{kinds[entry.kind].one[lang]}</div>
            <h1 className="mt-4 text-balance font-serif text-4xl leading-[1.1] tracking-tight sm:text-6xl">{entry.name}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed sm:text-xl">{entry.summary[lang]}</p>
            {(preview || demo || entry.source || entry.docs) && (
              <div className="mt-8 flex flex-wrap gap-3">
                {preview && <Button size="xl" className="max-sm:flex-1" asChild><a href="#preview">{t.preview}<ArrowDown aria-hidden="true" /></a></Button>}
                {demo && <Button size="xl" className="max-sm:flex-1" asChild><a href={demo}>{t.demo}<ArrowUpRight aria-hidden="true" /></a></Button>}
                {entry.source && <Button size="xl" variant={demo ? "outline" : "default"} className="max-sm:flex-1" asChild><a href={entry.source}><Github aria-hidden="true" />{t.source}</a></Button>}
                {entry.docs && <Button size="xl" variant="ghost" className="max-sm:hidden" asChild><a href={entry.docs}><BookOpen aria-hidden="true" />{t.docs}</a></Button>}
              </div>
            )}
            <h2 className="mt-12 text-xl font-semibold tracking-tight">{t.useWhen}</h2>
            <p className="mt-2 max-w-2xl leading-relaxed text-muted-foreground">{entry.useCase[lang]}</p>
            {command && (
              <div className="mt-10 max-w-3xl">
                <h2 className="mb-3 text-xl font-semibold tracking-tight">{entry.install ? t.install : t.clone}</h2>
                <CopyCommand command={command} lang={lang} />
              </div>
            )}
          </div>
          <dl className="h-fit border-t text-sm lg:mt-12 [&>div]:border-b [&>div]:py-4 [&_dd]:mt-1 [&_dd]:leading-relaxed [&_dt]:text-muted-foreground">
            <div><dt>{t.status}</dt><dd>{statuses[entry.status].about[lang]}</dd></div>
            <div><dt>{t.licence}</dt><dd>{licence}{entry.note && <span className="mt-1 block text-muted-foreground">{entry.note[lang]}</span>}</dd></div>
            {entry.stack.length > 0 && <div><dt>{t.stack}</dt><dd>{entry.stack.join(", ")}</dd></div>}
            <div><dt>{t.updated}</dt><dd>{entry.updated ? <time dateTime={entry.updated}>{day(entry.updated, lang)}</time> : t.updatedNone}</dd></div>
            {entry.docs && <div className="sm:hidden"><dt>{t.docs}</dt><dd><a className="inline-flex min-h-11 items-center gap-1 underline underline-offset-4" href={entry.docs}>{entry.name}<ArrowUpRight className="size-3.5" aria-hidden="true" /></a></dd></div>}
          </dl>
        </div>
        {preview && (
          <section id="preview" aria-labelledby="preview-title" className="mt-14 scroll-mt-24">
            <h2 id="preview-title" className="text-xl font-semibold tracking-tight">{t.preview}</h2>
            <p className="mb-5 mt-1 text-muted-foreground">{t.previewNote}</p>
            <LivePreview src={preview} title={`${t.preview}: ${entry.name}`} lang={lang} />
          </section>
        )}
        <StructuredData data={projectData(entry, lang)} />
        {others.length > 0 && (
          <nav aria-label={t.more} className="mt-16 border-t pt-8">
            <h2 className="mb-3 text-xl font-semibold tracking-tight">{t.more}</h2>
            <ul className="grid sm:grid-cols-2 sm:gap-x-10">
              {others.map((other) => (
                <li key={other.slug} className="border-b">
                  <a className="block py-4 underline-offset-4 hover:underline" href={paths.project(other.slug)[lang]}>
                    <span className="font-medium">{other.name}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{other.summary[lang]}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </main>
    </SiteFrame>
  );
}
