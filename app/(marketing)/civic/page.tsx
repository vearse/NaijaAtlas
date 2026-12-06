import CivicHubClient from "@/components/civic/CivicHubClient";
import { loadCivicHubData } from "@/lib/server/loadCivicHubData";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Civic",
  description:
    "Find your polling unit, the INEC 2027 candidate roster for every senate and House race, your representatives, and focused election and security maps.",
  path: "/civic",
});

export default function CivicHubPage() {
  const data = loadCivicHubData();
  return <CivicHubClient {...data} />;
}
