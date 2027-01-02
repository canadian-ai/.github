import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { THEME_SCRIPT } from "@/components/theme-script";
import { copy, localeOf, paths } from "@/lib/copy";
import type { Lang, Text } from "@/lib/catalogue";
import "@/app/globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin", "latin-ext"], variable: "--font-playfair", display: "swap" });

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#161717" },
  ],
};

/** The head of one page: its own address, and the same page in the other language. */
export function pageMetadata(lang: Lang, path: Text, title = copy[lang].title, description = copy[lang].description, picture = "home"): Metadata {
  const images = [{ url: `/og/${lang}/${picture}.png`, width: 1200, height: 630, alt: title }];
  return {
    metadataBase: new URL("https://open.canadian-ai.ca"),
    title,
    description,
    alternates: { canonical: path[lang], languages: { en: path.en, fr: path.fr, "x-default": path.en }, types: { "text/plain": "/llms.txt" } },
    robots: { index: true, follow: true },
    icons: { icon: "/favicon.svg" },
    openGraph: { title, description, type: "website", url: path[lang], siteName: "Canadian AI Open", locale: localeOf(lang).replace("-", "_"), images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
export const homeMetadata = (lang: Lang) => pageMetadata(lang, paths.home);

/** The document around every page. English and French each have their own root layout, so `lang` is right in the first byte. */
export function Document({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <html lang={localeOf(lang)} suppressHydrationWarning className={`${inter.variable} ${playfair.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="bg-background font-sans text-foreground antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
