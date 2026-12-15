"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import LandingSearch from "@/components/landing/LandingSearch";
import HeroMapHud from "@/components/landing/HeroMapHud";
import HeroNigeriaMap from "@/components/landing/HeroNigeriaMap";
import type { LandingStateCard } from "@/lib/landing/landingPageTypes";

type Props = {
  spotlightOpen: boolean;
  onSpotlightClose: () => void;
  states: LandingStateCard[];
};

const IDLE_MS = 20_000;

/** Two display-size lines so the hero stays the original weight. */
const HEADLINES = [
  {
    lead: "Understand Nigeria.",
    accent: "Discover every region, state and LGA.",
    href: "/explore",
  },
  {
    lead: "Find opportunities.",
    accent: "Markets, minerals, and trade.",
    href: "/economy",
  },
  {
    lead: "Where to travel.",
    accent: "Festivals, coasts, and cities.",
    href: "/travel",
  },
  {
    lead: "Meet the people.",
    accent: "Cultures across Nigeria.",
    href: "/people",
  },
  {
    lead: "From the creeks to the Sahel.",
    accent: "One living map.",
    href: "/explore",
  },
  {
    lead: "See civic Nigeria.",
    accent: "Wards, votes, and districts.",
    href: "/civic",
  },
] as const;

const QUICK_FILTERS = [
  { label: "Lagos", href: "/places/lagos" },
  { label: "Osun-Osogbo Festival", href: "/travel#festivals" },
  { label: "Kainji Lake", href: "/land?layer=lakes" },
  { label: "Senate districts", href: "/civic" },
];

export default function LandingHero({
  spotlightOpen,
  onSpotlightClose,
  states,
}: Props) {
  const reduceMotion = useReducedMotion();
  const [slide, setSlide] = useState(0);
  const [line, setLine] = useState(0);
  const lastTouch = useRef(Date.now());
  const touch = () => {
    lastTouch.current = Date.now();
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      if (Date.now() - lastTouch.current >= IDLE_MS) {
        setSlide((s) => (s + 1) % 2);
        lastTouch.current = Date.now();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const id = window.setInterval(() => {
      setLine((n) => (n + 1) % HEADLINES.length);
    }, 7000);
    return () => window.clearInterval(id);
  }, [reduceMotion]);

  const fade = (delay: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay },
        };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      <div className="lg:col-span-6 flex flex-col space-y-6">
        <motion.div
          className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-primary-tint-soft border border-primary-container/15 w-fit"
          {...fade(0)}
        >
          <span className="w-2 h-2 rounded-full bg-primary-container landing-pulse-radar" aria-hidden />
          <span className="text-label-caps text-primary-container uppercase font-semibold">
            Nigeria in high resolution
          </span>
        </motion.div>

        <motion.h1
          className="min-h-[7.5rem] font-landing-display text-display-hero-mobile text-text-primary-container leading-[1.08] tracking-tight md:min-h-[10rem] md:text-display-hero"
          {...fade(0.05)}
        >
          <AnimatePresence mode="wait">
            <motion.span
              key={HEADLINES[line].lead}
              className="block"
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -12 }}
              transition={{ duration: 0.55 }}
            >
              <span className="block">{HEADLINES[line].lead}</span>
              <Link
                href={HEADLINES[line].href}
                className="block text-primary-container hover:text-primary-hover underline decoration-primary-container/30 underline-offset-4"
              >
                {HEADLINES[line].accent}
              </Link>
            </motion.span>
          </AnimatePresence>
        </motion.h1>

        <motion.p
          className="text-body-lg text-text-secondary max-w-xl"
          {...fade(0.1)}
        >
          Every state, people and place, on one living map.
        </motion.p>

        <motion.div className="pt-2" {...fade(0.15)}>
          <LandingSearch
            spotlightOpen={spotlightOpen}
            onSpotlightClose={onSpotlightClose}
          />
        </motion.div>

<motion.div
          className="flex flex-wrap items-center gap-2 text-label-md text-text-secondary pt-1"
          {...fade(0.2)}
        >
          <span className="text-body-sm text-text-muted">Popular:</span>
          {QUICK_FILTERS.map((f) => (
            <a
              key={f.label}
              href={f.href}
              className="px-3 py-1 rounded-full bg-surface-base hover:bg-primary-tint-soft border border-border-subtle hover:border-primary-container/30 text-text-secondary hover:text-primary-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {f.label}
            </a>
          ))}
        </motion.div>
      </div>

      <motion.div
        className="lg:col-span-6 relative select-none"
        {...fade(0.12)}
        onPointerDown={touch}
        onPointerMove={touch}
        onKeyDown={touch}
        onFocus={touch}
      >
        <div className="relative min-h-[440px] overflow-hidden">
          <div
            className="flex w-[200%] transition-transform duration-700 ease-out motion-reduce:transition-none"
            style={{ transform: `translateX(-${slide * 50}%)` }}
          >
            <div
              className="flex w-1/2 items-center justify-center px-1"
              aria-hidden={slide !== 0}
              inert={slide !== 0 ? true : undefined}
            >
              <HeroNigeriaMap states={states} />
            </div>
            <div
              className="flex min-h-[440px] w-1/2 items-center justify-center"
              aria-hidden={slide !== 1}
              inert={slide !== 1 ? true : undefined}
            >
              <HeroMapHud />
            </div>
          </div>
        </div>
        <div className="mt-3 flex justify-center gap-2" role="tablist" aria-label="Hero panels">
          {["Nigeria map", "Live atlas"].map((label, i) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={slide === i}
              aria-label={label}
              onClick={() => {
                setSlide(i);
                touch();
              }}
              className={`h-2 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 ${
                slide === i ? "w-6 bg-primary-container" : "w-2 bg-border-default hover:bg-border-strong"
              }`}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
}
