import { Document, homeMetadata } from "@/components/document";

export { viewport } from "@/components/document";
export const metadata = homeMetadata("fr");
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Document lang="fr">{children}</Document>;
}
