import LandHubClient from "@/components/land/LandHubClient";
import { loadLandHubData } from "@/lib/server/loadLandHubData";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Land",
  description:
    "Nigeria's physical geography — plateaus, mountain ranges, rivers, lakes, lagoons and the Atlantic coastline, plus the six geopolitical zones and their member states.",
  path: "/land",
});

export default function LandHubPage() {
  const data = loadLandHubData();
  return <LandHubClient {...data} />;
}
