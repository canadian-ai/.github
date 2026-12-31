import { ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { LivePreview } from "@/components/live-preview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { find, type Lang, previewFor } from "@/lib/catalogue";
import { copy, paths } from "@/lib/copy";

/** Two things to try before reading anything: an agent at work, and the Directory. */
export function Spotlight({ lang }: { lang: Lang }) {
  const t = copy[lang];
  const demo = find("open-demo")!;
  const directory = find("directory")!;
  const site = `https://directory.canadian-ai.ca/${lang}`;
  return (
    <section aria-labelledby="try-title" className="border-t pb-14 pt-8 md:pb-20 md:pt-12">
      <h2 id="try-title" className="font-serif text-3xl tracking-tight sm:text-4xl">{t.tryTitle}</h2>
      <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
        <div className="min-w-0">
          <h3 className="text-xl font-semibold tracking-tight">{t.agentTitle}</h3>
          <p className="mb-5 mt-1 max-w-2xl leading-relaxed text-muted-foreground">{t.agentBody}</p>
          <LivePreview src={previewFor(demo, lang)!} title={t.agentTitle} lang={lang} tall={400} />
          <div className="mt-5 flex flex-wrap gap-3">
            <Button size="xl" className="max-sm:w-full" asChild><a href={`https://brand.canadian-ai.ca/sink?watch=${lang}`}>{t.agentTour}<ArrowUpRight aria-hidden="true" /></a></Button>
            <Button size="xl" variant="ghost" className="max-sm:w-full" asChild><a href={paths.project(demo.slug)[lang]}>{t.aboutProject(demo.name)}</a></Button>
          </div>
        </div>
        <div className="border-t pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
          <h3 className="text-xl font-semibold tracking-tight">{directory.name}</h3>
          <p className="mb-5 mt-1 leading-relaxed text-muted-foreground">{directory.summary[lang]}</p>
          <form action={`${site}/search`} method="get" role="search" className="grid gap-3">
            <label htmlFor="directory-q" className="text-sm font-medium">{t.directoryLabel}</label>
            <div className="flex gap-2">
              <Input id="directory-q" name="q" type="search" required className="h-11 min-w-0 rounded-none text-base" placeholder={t.directoryHint} />
              <Button type="submit" size="xl" className="flex-none px-4" aria-label={t.directorySearch}><Search aria-hidden="true" /></Button>
            </div>
          </form>
          <ul className="mt-5 border-t text-sm font-medium">
            <li className="border-b"><a className="flex min-h-11 items-center justify-between gap-2 underline-offset-4 hover:underline" href={site}>{t.directoryOpen}<ArrowUpRight className="size-4" aria-hidden="true" /></a></li>
            <li className="border-b"><a className="flex min-h-11 items-center justify-between gap-2 underline-offset-4 hover:underline" href={paths.project(directory.slug)[lang]}>{t.directoryHost}<ArrowRight className="size-4" aria-hidden="true" /></a></li>
          </ul>
        </div>
      </div>
    </section>
  );
}
