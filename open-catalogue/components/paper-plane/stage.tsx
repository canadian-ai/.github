"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { inFrench } from "./french";

/** Runs the loop while it is on screen. People who ask for less motion get the still, and can press play. */
export function PaperPlaneStage({ lang = "en", step, mark, footer, children }: { lang?: "en" | "fr"; step: string; mark: string; footer?: ReactNode; children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLParagraphElement>(null);
  const clock = useRef<number | null>(null);
  const asked = useRef(false);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  useEffect(() => {
    const root = stage.current;
    const keepStill = !asked.current && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!playing || !root || keepStill) return;
    let frame = 0;
    let gone = false;
    let watch: IntersectionObserver | undefined;
    void Promise.all([import("./scene"), import("./crew")]).then(([{ Painter }, { LOOP, STEPS, STILL, stepAt }]) => {
      const live = root.querySelector("[data-pp-live]");
      if (gone || !live) return;
      const painter = new Painter(live, mark);
      let last = 0;
      const tick = (now: number) => {
        const passed = last ? Math.min((now - last) / 1000, 0.1) : 0;
        last = now;
        const t = ((clock.current ?? STILL) + passed) % LOOP;
        clock.current = t;
        painter.draw(t);
        const text = lang === "fr" ? inFrench(STEPS[stepAt(t)]!.text) : STEPS[stepAt(t)]!.text;
        if (words.current && words.current.textContent !== text) words.current.textContent = text;
        frame = requestAnimationFrame(tick);
      };
      watch = new IntersectionObserver((entries) => {
        const seen = entries[entries.length - 1]!.isIntersecting;
        cancelAnimationFrame(frame);
        last = 0;
        if (seen) frame = requestAnimationFrame(tick);
      });
      watch.observe(root);
    });
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      watch?.disconnect();
    };
  }, [playing, mark, lang]);

  return (
    <div ref={stage} className="relative isolate overflow-hidden border-y border-border bg-[var(--cai-color-surface-primary-weakest)] dark:bg-card sm:border-x">
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between py-2 pl-5 pr-2 sm:pl-7">
        <p ref={words} aria-hidden="true" className="text-sm text-muted-foreground">{step}</p>
        <button
          type="button"
          className="grid size-11 place-items-center text-muted-foreground transition-colors hover:text-foreground"
          aria-label={(lang === "fr" ? inFrench : String)(playing ? "Pause the robotic arms" : "Play the robotic arms")}
          onClick={() => {
            asked.current = true;
            setPlaying(!playing);
          }}
        >
          {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
        </button>
      </div>
      <div className="pp">{children}</div>
      <div className="relative z-10">{footer}</div>
    </div>
  );
}
