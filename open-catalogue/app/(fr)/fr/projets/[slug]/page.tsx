import { notFound } from "next/navigation";
import { ProjectPage, projectMetadata } from "@/components/project-page";
import { entries, find } from "@/lib/catalogue";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => entries.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props) {
  const entry = find((await params).slug);
  return entry ? projectMetadata("fr", entry) : {};
}

export default async function Page({ params }: Props) {
  const entry = find((await params).slug);
  if (!entry) notFound();
  return <ProjectPage lang="fr" entry={entry} />;
}
