import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Catalogue } from "@/components/catalogue";
import { PaperPlane } from "@/components/paper-plane/paper-plane";
import { SiteFrame } from "@/components/site-frame";
import { Spotlight } from "@/components/spotlight";
import { StructuredData } from "@/components/structured-data";
import { Button } from "@/components/ui/button";
import { entries, type Lang } from "@/lib/catalogue";
import { copy, paths } from "@/lib/copy";
import { homeData } from "@/lib/structured-data";

export function HomePage({ lang }: { lang: Lang }) {
  const t = copy[lang];
  const available = entries.filter((entry) => entry.status === "available").length;
  return (
    <SiteFrame lang={lang} path={paths.home} target="#projects">
      <main className="mx-auto max-w-7xl px-5 sm:px-10">
        <section className="grid items-center gap-9 pb-14 pt-8 sm:pt-14 md:gap-12 lg:grid-cols-2 lg:py-16">
          <div>
            <h1 className="text-balance font-serif text-[clamp(3.1rem,6.2vw,6.25rem)] font-normal leading-[1.05] tracking-[-.045em]">
              {t.headline[0]}<br />
              <span className="text-[var(--cai-color-text-primary)] dark:text-[var(--cai-color-surface-primary-weak)]">{t.headline[1]}</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground sm:mt-6">{t.intro}</p>
            <div className="mt-7 grid grid-cols-2 gap-3 sm:mt-8 sm:flex sm:flex-wrap">
              <Button size="xl" className="px-3 sm:px-6" asChild><a href="#projects">{t.explore} <ArrowDown /></a></Button>
              <Button size="xl" variant="outline" className="px-3 sm:px-6" asChild><a href="https://github.com/canadian-ai">{t.viewGithub} <ArrowUpRight /></a></Button>
            </div>
          </div>
          <div className="-mx-5 sm:mx-0">
            <PaperPlane lang={lang}>
              <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 px-5 pb-6 pt-1 sm:px-7 sm:pb-7">
                <p className="font-serif text-3xl leading-tight tracking-tight">{t.shared}</p>
                <dl className="grid w-full grid-cols-2 sm:flex sm:w-auto sm:gap-6">
                  <div className="flex flex-col-reverse"><dt className="text-sm text-muted-foreground">{t.available}</dt><dd className="text-3xl font-medium tabular-nums">{available}</dd></div>
                  <div className="flex flex-col-reverse border-l pl-6"><dt className="text-sm text-muted-foreground">{t.coming}</dt><dd className="text-3xl font-medium tabular-nums">{entries.length - available}</dd></div>
                </dl>
              </div>
            </PaperPlane>
          </div>
        </section>
        <Spotlight lang={lang} />
        <Catalogue lang={lang} />
        <StructuredData data={homeData(lang)} />
      </main>
    </SiteFrame>
  );
}
