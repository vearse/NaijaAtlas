import EconomyHubClient from "@/components/economy/EconomyHubClient";
import { loadEconomyHubData } from "@/lib/server/loadEconomyHubData";
import { loadPowerData } from "@/lib/server/loadPowerData";
import { buildPageMetadata } from "@/lib/seo/metadata";

export function generateMetadata() {
  const data = loadEconomyHubData();
  const mineralTotal = data.resources.length;
  return buildPageMetadata({
    title: "Economy",
    description: `Nigeria's commercial geography: ${mineralTotal} mineral catalogue entries (${data.mineralTypesShown} types in Browse by sector), operating and proposed port complexes, agro-ecological belts, and NERC grid-connected power plants.`,
    path: "/economy",
  });
}

export default function EconomyHubPage() {
  const data = loadEconomyHubData();
  const power = loadPowerData();
  return <EconomyHubClient {...data} power={power} />;
}
