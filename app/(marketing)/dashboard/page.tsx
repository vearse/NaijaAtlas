import { redirect } from "next/navigation";
import HubShell from "@/components/hub/HubShell";
import HubHeader from "@/components/hub/HubHeader";
import HubFooter from "@/components/hub/HubFooter";
import DashboardClient from "@/components/dashboard/DashboardClient";
import { getSession } from "@/lib/auth/session";
import { getUserLearnStats } from "@/lib/learn/submitRun";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Dashboard",
  description:
    "Your NaijaAtlas account — profile, Saves, short links, and Learn progress.",
  path: "/dashboard",
});

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session?.user) {
    redirect("/?auth=signup");
  }

  const learn = await getUserLearnStats(session.user.id);

  return (
    <HubShell>
      <HubHeader />
      <DashboardClient
        initialMe={{
          user: {
            id: session.user.id,
            email: session.user.email,
            name: session.user.name,
            preferredName: session.user.preferredName,
            country:
              "country" in session.user
                ? (session.user.country as string | null | undefined) ?? null
                : null,
          },
          learn,
        }}
      />
      <HubFooter />
    </HubShell>
  );
}
