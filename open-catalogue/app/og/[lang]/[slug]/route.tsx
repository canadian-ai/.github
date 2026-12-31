import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { entries, find, type Lang } from "@/lib/catalogue";
import { copy, kinds, statuses } from "@/lib/copy";

/** The picture a link shows when somebody shares it: one for each page and language, drawn once when the site is built. */
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => (["en", "fr"] as const).flatMap((lang) => [{ lang, slug: "home.png" }, ...entries.map((entry) => ({ lang, slug: `${entry.slug}.png` }))]);

const font = (family: string, weight: number) => readFile(join(process.cwd(), `node_modules/@fontsource/${family}/files/${family}-latin-${weight}-normal.woff`));

export async function GET(_: Request, { params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = (await params) as { lang: Lang; slug: string };
  const entry = find(slug.replace(/\.png$/, ""));
  const t = copy[lang];
  const [serif, sans, strong, logo] = await Promise.all([font("playfair-display", 400), font("inter", 400), font("inter", 600), readFile(join(process.cwd(), "public/logo-black.svg"), "base64")]);
  const title = entry?.name ?? t.headline.join(" ");
  const body = entry?.summary[lang] ?? t.intro;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#ffffff", color: "#161717", fontFamily: "Inter" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 30 }}>
          {/* biome-ignore lint/performance/noImgElement: this is a drawing, not a page. */}
          <img alt="" src={`data:image/svg+xml;base64,${logo}`} width={52} height={52} />
          <span style={{ fontFamily: "Playfair Display", fontSize: 36 }}>Canadian AI Open</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: "Playfair Display", fontSize: title.length > 24 ? 84 : 108, lineHeight: 1.05, letterSpacing: "-0.03em" }}>{title}</div>
          <div style={{ marginTop: 28, maxWidth: 980, fontSize: 34, lineHeight: 1.4, color: "#4b4f4e" }}>{body}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", borderTop: "2px solid #161717", paddingTop: 22, fontSize: 26, fontWeight: 600 }}>
          <span>{entry ? `${kinds[entry.kind].one[lang]} · ${statuses[entry.status].label[lang]}` : t.projects}</span>
          <span>open.canadian-ai.ca</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [{ name: "Playfair Display", data: serif, weight: 400 }, { name: "Inter", data: sans, weight: 400 }, { name: "Inter", data: strong, weight: 600 }] },
  );
}
