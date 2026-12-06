import DataHubClient from "@/components/data/DataHubClient";
import { loadDataHubData } from "@/lib/server/loadDataHubData";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Data",
  description:
    "Ranked state indicators for 36 states and the FCT — IGR trends, literacy and school enrolment — with choropleths, source notes and reserved columns.",
  path: "/data",
});

export default function DataHubPage() {
  const data = loadDataHubData();
  return <DataHubClient {...data} />;
}
