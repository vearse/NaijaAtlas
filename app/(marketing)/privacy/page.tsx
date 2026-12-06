import HubShell from "@/components/hub/HubShell";
import HubHeader from "@/components/hub/HubHeader";
import HubFooter from "@/components/hub/HubFooter";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Privacy & terms",
  description:
    "How NaijaAtlas handles polling-unit lookup, analytics, sponsors, and quiz progress stored on your device.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <HubShell>
      <HubHeader />
      <main className="mx-auto max-w-3xl px-4 py-12 md:px-8 prose prose-slate">
        <h1 className="font-landing-display text-headline-xl text-text-primary not-prose">
          Privacy &amp; terms
        </h1>
        <p className="text-body-md text-text-secondary not-prose mt-3">
          Last updated: December 2026. This page describes how NaijaAtlas
          (naija-atlas.netlify.app) works today.
        </p>

        <h2>Polling-unit lookup</h2>
        <p>
          The Civic map can locate your polling unit from an INEC polling-unit
          code or by choosing state, LGA, and ward. We do not ask for your
          voter identification number (VIN) or permanent voter card details.
        </p>

        <h2>Analytics</h2>
        <p>
          We may use privacy-focused analytics (for example PostHog) to understand
          which pages and map modes are used. Configure your browser or block
          trackers if you prefer not to send usage events.
        </p>

        <h2>Sponsors &amp; third parties</h2>
        <p>
          Some hubs may show sponsor or partner links. Those sites have their own
          policies; follow their terms when you leave NaijaAtlas.
        </p>

        <h2>Accounts &amp; Learn quiz progress</h2>
        <p>
          Creating an account stores your full name, preferred name (shown on
          the public Learn leaderboard), email, and a hashed password. Device
          quiz progress still saves in your browser. When you are signed in,
          finished Learn runs can sync to our database for leaderboards, Saves,
          and short links. You can sign out from the Dashboard.
        </p>

        <h2>Data sources</h2>
        <p>
          Maps and rankings combine public INEC, NBS, and other open datasets.
          Figures are shown as published; we do not sell personal data.
        </p>

        <h2>Contact</h2>
        <p>
          Questions about this policy can be sent through the project&apos;s
          public contact channels listed on the home page footer.
        </p>
      </main>
      <HubFooter />
    </HubShell>
  );
}