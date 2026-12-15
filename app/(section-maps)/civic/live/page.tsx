import type { Metadata } from "next";
import LiveResultsWorkspace from "@/components/live/LiveResultsWorkspace";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live presidential result",
  description:
    "Running presidential results for APC, NDC, and ADC, by state and local government.",
};

export default function LivePresidentialPage() {
  return <LiveResultsWorkspace />;
}
