import TravelHubClient from "@/components/travel/TravelHubClient";
import { loadTravelHubData } from "@/lib/server/loadTravelHubData";
import { loadFestivalsCalendar } from "@/lib/server/loadFestivalsCalendar";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Travel",
  description:
    "Nigeria's documented destinations and cities — national parks, waterfalls, heritage sites, resorts and mapped cities, with the states and landmarks behind each one.",
  path: "/travel",
});

export default function TravelHubPage() {
  const data = loadTravelHubData();
  const festivals = loadFestivalsCalendar();
  return <TravelHubClient data={data} festivals={festivals} />;
}
