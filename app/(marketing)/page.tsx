import LandingPageClient from "@/components/landing/LandingPageClient";
import { loadLandingPageData } from "@/lib/server/loadLandingPageData";
import { loadLandingDailyTeaser } from "@/lib/server/loadLandingDailyTeaser";
import { loadLandingFestivalFeature } from "@/lib/server/loadLandingFestivalFeature";
import { loadLandHubData } from "@/lib/server/loadLandHubData";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { siteConfig } from "@/lib/seo/site";

export const metadata = buildPageMetadata({
  title: siteConfig.name,
  description:
    "Explore, discover, and reimagine Nigeria with data and maps. States, LGAs, polling units, elections, rankings, and cultural homelands on one atlas.",
  path: "/",
  ogTitle: `${siteConfig.name} — Explore Nigeria with data & maps`,
});

export default function HomePage() {
  const data = loadLandingPageData();
  const dailyTeaser = loadLandingDailyTeaser();
  const festivalFeature = loadLandingFestivalFeature();
  const { highlights } = loadLandHubData();
  return (
    <LandingPageClient
      {...data}
      dailyTeaser={dailyTeaser}
      festivalFeature={festivalFeature}
      highlights={highlights}
    />
  );
}
