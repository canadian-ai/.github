"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { track } from "@vercel/analytics";
import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/catalogue";
import { copy } from "@/lib/copy";

/** One command, with a button that copies it. Without clipboard access the text is selected instead. */
export function CopyCommand({ command, lang, slug, kind, event = "install_copy" }: { command: string; lang: Lang; slug?: string; kind?: string; event?: string }) {
  const t = copy[lang];
  const text = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <div className="flex items-stretch border bg-card">
      <pre tabIndex={0} className="min-w-0 flex-1 overflow-x-auto px-4 py-3 text-sm leading-relaxed"><code ref={text}>{command}</code></pre>
      <Button
        type="button"
        variant="ghost"
        className="h-auto min-h-11 min-w-24 flex-none rounded-none border-l"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(command);
            setCopied(true);
            if (slug) track(event, { slug, kind: kind ?? "unknown", lang });
          } catch {
            if (text.current) getSelection()?.selectAllChildren(text.current);
          }
        }}
      >
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        <span aria-live="polite">{copied ? t.copied : t.copy}</span>
      </Button>
    </div>
  );
}
