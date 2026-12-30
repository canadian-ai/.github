"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

const PAGE = { light: "#ffffff", dark: "#161717" };

function apply(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute("content", dark ? PAGE.dark : PAGE.light));
}
const chosen = () => {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null;
  }
};

/** The brand site's light and dark switch: a moon or a sun, remembered under `theme` on this device only. */
export function ThemeToggle({ className, lang = "en" }: { className?: string; lang?: "en" | "fr" }) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const now = document.documentElement.classList.contains("dark");
    setDark(now);
    apply(now);
    const device = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => {
      if (chosen()) return;
      apply(device.matches);
      setDark(device.matches);
    };
    device.addEventListener("change", follow);
    return () => device.removeEventListener("change", follow);
  }, []);
  return (
    <Button
      type="button"
      variant="outline"
      size="icon-lg"
      className={className}
      aria-label={lang === "fr" ? (dark ? "Passer au mode clair" : "Passer au mode sombre") : dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => {
        const next = !document.documentElement.classList.contains("dark");
        apply(next);
        setDark(next);
        try {
          localStorage.setItem("theme", next ? "dark" : "light");
        } catch {
          /* Private browsing: the choice lasts for this page only. */
        }
      }}
    >
      <Moon aria-hidden="true" className="dark:hidden" />
      <Sun aria-hidden="true" className="hidden dark:block" />
    </Button>
  );
}
