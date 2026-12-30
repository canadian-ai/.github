import type { Metadata } from "next";
import { Document } from "@/components/document";
import { SiteFrame } from "@/components/site-frame";
import { Button } from "@/components/ui/button";
import { paths } from "@/lib/copy";

export { viewport } from "@/components/document";
export const metadata: Metadata = { title: "Page not found · Page introuvable", robots: { index: false }, icons: { icon: "/favicon.svg" } };

/** One page for every address that does not exist. It cannot know the visitor's language, so it says both. */
export default function NotFound() {
  return (
    <Document lang="en">
      <SiteFrame lang="en" path={paths.home}>
        <main id="main" className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:grid-cols-2 sm:px-10 sm:py-24">
          <div>
            <h1 className="font-serif text-4xl tracking-tight">Page not found</h1>
            <p className="mb-6 mt-3 text-muted-foreground">This address does not exist, or has moved.</p>
            <Button size="xl" asChild><a href="/">All projects</a></Button>
          </div>
          <div lang="fr-CA">
            <h2 className="font-serif text-4xl tracking-tight">Page introuvable</h2>
            <p className="mb-6 mt-3 text-muted-foreground">Cette adresse n’existe pas, ou a changé.</p>
            <Button size="xl" variant="outline" asChild><a href="/fr">Tous les projets</a></Button>
          </div>
        </main>
      </SiteFrame>
    </Document>
  );
}
