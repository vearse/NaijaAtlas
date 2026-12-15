import { Inter } from "next/font/google";
import "../landing.css";

const inter = Inter({
  variable: "--font-landing-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const interDisplay = Inter({
  variable: "--font-landing-display",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`${inter.variable} ${interDisplay.variable} font-landing min-h-screen bg-surface-base text-text-primary antialiased selection:bg-primary-tint-soft selection:text-primary-container`}
    >
      {children}
    </div>
  );
}
