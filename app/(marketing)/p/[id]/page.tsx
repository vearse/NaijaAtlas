import ProjectOpenClient from "@/components/projects/ProjectOpenClient";
import { buildPageMetadata } from "@/lib/seo/metadata";

export function generateMetadata() {
  return buildPageMetadata({
    title: "Open project",
    description: "Restore a saved NaijaAtlas view.",
    path: "/p/view",
  });
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProjectOpenClient projectId={id} />;
}