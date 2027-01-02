"use client";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/catalogue";
import { copy } from "@/lib/copy";

/**
 * A working preview from brand.canadian-ai.ca, framed. It follows this page's light or dark and says how tall it is.
 * If it does not answer, the visitor gets a link instead of an empty box.
 * `fill` is for a preview that scrolls inside itself: it takes the space its parent has left.
 */
export function LivePreview({ src, title, lang, tall = 420, fill = false }: { src: string; title: string; lang: Lang; tall?: number; fill?: boolean }) {
  const t = copy[lang];
  const frame = useRef<HTMLIFrameElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [height, setHeight] = useState<number | null>(null);
  const [silent, setSilent] = useState(false);
  useEffect(() => {
    const page = document.documentElement;
    const theme = () => (page.classList.contains("dark") ? "dark" : "light");
    const origin = new URL(src).origin;
    setUrl(`${src}?theme=${theme()}`);
    const hear = (event: MessageEvent) => {
      if (event.origin !== origin || event.source !== frame.current?.contentWindow || event.data?.type !== "open-preview") return;
      const next = Number(event.data.height);
      if (next > 0 && next < 4000) setHeight(next);
      setSilent(false);
    };
    addEventListener("message", hear);
    const watch = new MutationObserver(() => frame.current?.contentWindow?.postMessage({ theme: theme() }, origin));
    watch.observe(page, { attributes: true, attributeFilter: ["class"] });
    return () => { removeEventListener("message", hear); watch.disconnect(); };
  }, [src]);
  return (
    <div className={fill ? "flex min-h-0 flex-1 flex-col border-t" : "border"}>
      <iframe
        ref={frame}
        src={url ?? undefined}
        title={title}
        loading="lazy"
        allow="autoplay; clipboard-write; cross-origin-isolated"
        className={fill ? "block min-h-0 w-full flex-1" : "block w-full"}
        style={fill ? undefined : { height: height ?? tall }}
        onLoad={() => { if (url) setTimeout(() => setHeight((now) => { if (now === null) setSilent(true); return now; }), 4000); }}
      />
      {silent && <p className="border-t p-4 text-sm"><a className="inline-flex min-h-11 items-center gap-1 underline underline-offset-4" href={src}>{t.previewAlone}<ArrowUpRight className="size-3.5" aria-hidden="true" /></a></p>}
      <noscript><p className="border-t p-4 text-sm"><a className="underline underline-offset-4" href={src}>{t.previewAlone}</a></p></noscript>
    </div>
  );
}
