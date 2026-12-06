import PlacesHubClient from "@/components/places/PlacesHubClient";
import { loadPlacesDirectoryData } from "@/lib/server/loadPlacesPageData";
import { loadExplorerPageData } from "@/lib/server/loadExplorerPageData";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Places",
  description:
    "Directory of Nigeria's states and LGAs — capitals, zones, polling units, and state profiles.",
  path: "/places",
});

export default function PlacesPage() {
  const directory = loadPlacesDirectoryData();
  const explorer = loadExplorerPageData();
  return (
    <PlacesHubClient
      directory={directory}
      compareStates={explorer.states}
      compareContents={explorer.stateContent}
      compareLgas={explorer.lgas}
      compareBundle={explorer.compareBundle}
    />
  );
}