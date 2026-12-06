import HubShell from "@/components/hub/HubShell";
import HubHeader from "@/components/hub/HubHeader";
import HubFooter from "@/components/hub/HubFooter";
import HubBreadcrumb from "@/components/hub/HubBreadcrumb";
import LeaderboardHallPanel from "@/components/learn/LeaderboardHallPanel";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Learn leaderboard",
  description:
    "NaijaAtlas Learn leaderboard — points from every game, with weekly and monthly filters.",
  path: "/learn/leaderboard",
});

export default function LearnLeaderboardPage() {
  return (
    <HubShell>
      <HubHeader active="learn" />
      <HubBreadcrumb
        trail={[
          { label: "Learn", href: "/learn" },
          { label: "Leaderboard", href: "/learn/leaderboard" },
        ]}
      />
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-6 md:px-6">
        <LeaderboardHallPanel limit={25} hideFullLink />
      </main>
      <HubFooter />
    </HubShell>
  );
}