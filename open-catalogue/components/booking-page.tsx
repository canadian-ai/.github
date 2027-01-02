import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { pageMetadata } from "@/components/document";
import { LivePreview } from "@/components/live-preview";
import { SiteFrame } from "@/components/site-frame";
import { type Lang, previewUrl } from "@/lib/catalogue";
import { copy, paths } from "@/lib/copy";

export const bookingMetadata = (lang: Lang): Metadata => pageMetadata(lang, paths.booking, `${copy[lang].bookingTitle} · Canadian AI Open`, copy[lang].bookingBody, "open-demo");

/** A made-up barber shop with a player on it. It fills the first screen, so the shop and its controls are both in view on a phone. */
export function BookingPage({ lang }: { lang: Lang }) {
  const t = copy[lang];
  return (
    <SiteFrame lang={lang} path={paths.booking}>
      <main id="main" className="flex h-[calc(100svh-73px)] min-h-[34rem] flex-col">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-x-10 gap-y-2 px-5 py-3 sm:px-10 sm:py-6">
          <div>
            <h1 className="text-balance font-serif text-2xl leading-tight tracking-tight sm:text-4xl">{t.bookingTitle}</h1>
            <p className="mt-2 max-w-3xl text-muted-foreground max-sm:sr-only">{t.bookingBody}</p>
          </div>
          <a className="inline-flex min-h-11 items-center gap-2 text-sm font-medium underline-offset-4 hover:underline max-sm:hidden" href={paths.project("open-demo")[lang]}>{t.aboutProject("Open Demo")}<ArrowRight className="size-4" aria-hidden="true" /></a>
        </div>
        <LivePreview fill src={previewUrl("booking", lang)} title={t.bookingTitle} lang={lang} analytics={{ slug: "open-demo", lang, surface: "booking" }} />
      </main>
    </SiteFrame>
  );
}
