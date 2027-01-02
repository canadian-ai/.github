import { Github } from "lucide-react";
import { CaiLogo } from "@/components/component-library/starter-components/cai-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { checked, type Lang, type Text } from "@/lib/catalogue";
import { copy, day, localeOf, paths } from "@/lib/copy";

const link = "hover:underline underline-offset-4";

/** Header and footer. `path` is this page in both languages, for the language link. */
export function SiteFrame({ lang, path, target = "#main", children }: { lang: Lang; path: Text; target?: string; children: React.ReactNode }) {
  const t = copy[lang];
  const other: Lang = lang === "en" ? "fr" : "en";
  return (
    <>
      <a className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-background focus:p-3" href={target}>{t.skip}</a>
      <header className="sticky top-0 z-30 border-b bg-background">
        <nav aria-label={t.navigation} className="mx-auto flex min-h-[72px] max-w-7xl items-center justify-between gap-3 px-5 py-3 sm:px-10">
          <a href={paths.home[lang]} className="flex min-h-11 shrink-0 items-center gap-3" aria-label={t.home}>
            <CaiLogo aria-hidden="true" className="size-8" />
            <span className="flex items-baseline gap-2">
              <span className="font-serif text-xl font-bold leading-none tracking-tight max-[359px]:hidden">Canadian</span>
              <span className="text-[10px] font-semibold tracking-widest max-[359px]:hidden">AI</span>
              <span className="border-l pl-2 text-sm text-muted-foreground max-[359px]:border-0 max-[359px]:pl-0">Open</span>
            </span>
          </a>
          <div className="flex items-center gap-1 sm:gap-5">
            <a className={`hidden min-h-11 items-center py-2 text-sm font-medium sm:inline-flex ${link}`} href={`${paths.home[lang]}#projects`}>{t.projects}</a>
            <a className={`grid h-11 min-w-11 place-items-center px-2 text-sm font-medium ${link}`} href={path[other]} hrefLang={localeOf(other)} lang={localeOf(other)}>
              <span className="sm:hidden" aria-hidden="true">{other.toUpperCase()}</span>
              <span className="sr-only sm:not-sr-only">{t.other}</span>
            </a>
            <div className="flex gap-2">
              <ThemeToggle lang={lang} className="size-11" />
              <Button variant="outline" asChild size="lg" className="hidden h-11 sm:inline-flex">
                <a href="https://github.com/canadian-ai" aria-label={t.github}><Github />GitHub</a>
              </Button>
            </div>
          </div>
        </nav>
      </header>
      {children}
      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-8 text-sm text-muted-foreground sm:px-10">
          <a href="https://canadian-ai.ca" className="flex min-h-11 items-center gap-2 text-foreground"><CaiLogo className="size-6" aria-hidden="true" />Canadian AI Solutions</a>
          <div className="grid w-full grid-cols-2 gap-x-6 sm:flex sm:w-auto [&>a]:flex [&>a]:min-h-11 [&>a]:items-center">
            <a className={link} href="https://canadian-ai.ca">{t.company}</a>
            <a className={link} href="https://github.com/canadian-ai">GitHub</a>
            <a className={link} href="https://brand.canadian-ai.ca">{t.brand}</a>
            <a className={link} href="/catalogue.json">{t.data}</a>
            <a className={link} href="/llms.txt">{t.llms}</a>
          </div>
          <p className="w-full">{t.checked} <time dateTime={checked}>{day(checked, lang)}</time>.</p>
        </div>
      </footer>
    </>
  );
}
