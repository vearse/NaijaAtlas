import PeopleHubClient from "@/components/people/PeopleHubClient";
import { loadPeopleHubData } from "@/lib/server/loadPeopleHubData";
import { loadAllFestivals } from "@/lib/server/loadFestivalsCalendar";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "People",
  description:
    "96 documented cultural homelands on the map, four culture spotlights, and the languages recorded in each state — with confidence ratings where homelands are contested.",
  path: "/people",
});

export default function PeopleHubPage() {
  const data = loadPeopleHubData();
  // The dated catalogue misses most of the majors, so state-note celebrations
  // join it: the Celebration section is meant to show the whole year.
  const festivals = loadAllFestivals();
  return <PeopleHubClient {...data} festivals={festivals} />;
}
