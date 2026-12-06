import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StateProfileClient from "@/components/places/StateProfileClient";
import {
  allStateSlugs,
  loadStateProfileData,
} from "@/lib/server/loadPlacesPageData";
import { loadStateLgaSvg } from "@/lib/server/stateLgaSvg";
import { buildPageMetadata } from "@/lib/seo/metadata";

type PageProps = { params: Promise<{ state: string }> };

export async function generateStaticParams() {
  return allStateSlugs().map((state) => ({ state }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { state: slug } = await params;
  const profile = loadStateProfileData(slug);
  if (!profile) {
    return buildPageMetadata({
      title: "Places",
      path: "/places",
    });
  }
  return buildPageMetadata({
    title: profile.state.name,
    description: profile.content.description.slice(0, 160),
    path: `/places/${slug}`,
  });
}

export default async function StatePlacesPage({ params }: PageProps) {
  const { state: slug } = await params;
  const profile = loadStateProfileData(slug);
  if (!profile) notFound();
  return (
    <StateProfileClient {...profile} lgaSvg={loadStateLgaSvg(profile.state.id)} />
  );
}
