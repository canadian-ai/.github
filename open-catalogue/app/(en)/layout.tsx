import { Document, homeMetadata } from "@/components/document";

export { viewport } from "@/components/document";
export const metadata = homeMetadata("en");
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Document lang="en">{children}</Document>;
}
