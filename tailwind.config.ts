import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ng: {
          green: "#007345",
          gold: "#f59e0b",
        },
        background: "#101412",
        surface: "#101412",
        "surface-dim": "#101412",
        "surface-bright": "#363a38",
        "surface-container-lowest": "#0b0f0d",
        "surface-container-low": "#181c1a",
        "surface-container": "#1c201e",
        "surface-container-high": "#272b28",
        "surface-container-highest": "#323633",
        "on-surface": "#e0e3df",
        "on-surface-variant": "#bdcabe",
        "on-background": "#e0e3df",
        outline: "#879489",
        "outline-variant": "#3e4a41",
        primary: "#70db9d",
        "on-primary": "#00391f",
        "primary-container": "#007345",
        "primary-hover": "#005C37",
        "primary-pressed": "#00452A",
        "on-primary-container": "#FDFDFD",
        "primary-fixed": "#8df8b7",
        "inverse-primary": "#006d40",
        secondary: "#95d3ba",
        "secondary-container": "#0b513d",
        "on-secondary-container": "#83c2a9",
        "secondary-fixed-dim": "#95d3ba",
        tertiary: "#4fdbc8",
        "tertiary-container": "#008477",
        error: "#ffb4ab",
        "error-container": "#93000a",

        /* Light section-hub palette (NaijaAtlas light mode).
           Section hubs are light-only; `primary` stays the dark-surface
           token, `primary-container` is the light-mode green fill (NDS). */
        "primary-tint-soft": "#E6F5EE",
        "primary-tint-light": "#F4FAF7",
        "primary-fixed-dim": "#70db9d",
        "surface-card": "#FDFDFD",
        "surface-base": "#FAFAFA",
        "surface-canvas": "#FDFDFD",
        "border-subtle": "#EBEBEB",
        "border-default": "#D1D1D1",
        "border-strong": "#7B7B7B",
        "border-focus": "#008751",
        "text-primary": "#171717",
        "text-secondary": "#5C5C5C",
        "text-muted": "#5C5C5C",
        "text-disabled": "#A3A3A3",
        "metric-teal": "#0d9488",
        "metric-teal-tint": "#f0fdfa",
        "heritage-amber": "#d97706",
        "heritage-amber-tint": "#fffbeb",
        "alert-coral": "#e11d48",
        "alert-coral-tint": "#ffe4e6",
        "people-violet": "#7c3aed",
        "people-violet-tint": "#f5f3ff",
        "land-stone": "#4d7c0f",
        "land-stone-tint": "#f7fee7",
        "data-cyan": "#0891b2",
        "data-cyan-tint": "#ecfeff",
        "learn-mint": "#0d9488",
        "learn-mint-tint": "#f0fdfa",
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        landing: ["var(--font-landing-body)", "system-ui", "sans-serif"],
        "landing-display": [
          "var(--font-landing-display)",
          "system-ui",
          "sans-serif",
        ],
      },
      fontSize: {
        "display-hero": [
          "56px",
          {
            lineHeight: "64px",
            letterSpacing: "-0.03em",
            fontWeight: "800",
          },
        ],
        "display-hero-mobile": [
          "36px",
          {
            lineHeight: "44px",
            letterSpacing: "-0.02em",
            fontWeight: "800",
          },
        ],
        "headline-xl": [
          "40px",
          {
            lineHeight: "48px",
            letterSpacing: "-0.025em",
            fontWeight: "700",
          },
        ],
        "headline-xl-mobile": [
          "28px",
          {
            lineHeight: "36px",
            letterSpacing: "-0.02em",
            fontWeight: "700",
          },
        ],
        "headline-lg": [
          "32px",
          {
            lineHeight: "40px",
            letterSpacing: "-0.02em",
            fontWeight: "700",
          },
        ],
        "headline-md": [
          "24px",
          {
            lineHeight: "32px",
            letterSpacing: "-0.015em",
            fontWeight: "600",
          },
        ],
        "headline-sm": [
          "20px",
          {
            lineHeight: "28px",
            letterSpacing: "-0.01em",
            fontWeight: "600",
          },
        ],
        "body-lg": [
          "18px",
          {
            lineHeight: "28px",
            letterSpacing: "-0.005em",
          },
        ],
        "body-md": [
          "15px",
          {
            lineHeight: "24px",
            letterSpacing: "-0.005em",
          },
        ],
        "body-sm": [
          "13px",
          {
            lineHeight: "20px",
          },
        ],
        "label-caps": [
          "11px",
          {
            lineHeight: "16px",
            letterSpacing: "0.08em",
            fontWeight: "700",
          },
        ],
        "label-md": [
          "13px",
          {
            lineHeight: "18px",
            letterSpacing: "0.01em",
            fontWeight: "600",
          },
        ],
        "metric-mono": [
          "28px",
          {
            lineHeight: "32px",
            letterSpacing: "-0.02em",
            fontWeight: "600",
          },
        ],
      },
    },
  },
  plugins: [],
};

export default config;
