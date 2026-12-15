import type { Metadata } from "next";
import LiveAdminClient from "@/components/live/LiveAdminClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live results admin",
  robots: { index: false, follow: false },
};

export default function LiveAdminPage() {
  return <LiveAdminClient />;
}
