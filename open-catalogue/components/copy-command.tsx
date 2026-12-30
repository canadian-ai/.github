"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/catalogue";
import { copy } from "@/lib/copy";

/** One command, with a button that copies it. Without clipboard access the text is selected instead. */
export function CopyCommand({ command, lang }: { command: string; lang: Lang }) {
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
