import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    screens: { xs: "400px", sm: "640px", md: "768px", lg: "1024px", xl: "1280px" },
    extend: {
      colors: {
        // Все цвета через CSS-переменные (app/globals.css): так работают светлая и тёмная темы.
        accent: { DEFAULT: "rgb(var(--accent) / <alpha-value>)", strong: "rgb(var(--accent-strong) / <alpha-value>)", hover: "rgb(var(--accent-hover) / <alpha-value>)", ink: "rgb(var(--accent-ink) / <alpha-value>)", soft: "rgb(var(--accent-soft) / <alpha-value>)" },
        ink: { DEFAULT: "rgb(var(--ink) / <alpha-value>)", muted: "rgb(var(--ink-muted) / <alpha-value>)", faint: "rgb(var(--ink-faint) / <alpha-value>)" },
        line: "rgb(var(--line) / <alpha-value>)",
        page: "rgb(var(--page) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        warm: "rgb(var(--warm) / <alpha-value>)",
        inverse: { DEFAULT: "rgb(var(--inverse) / <alpha-value>)", ink: "rgb(var(--inverse-ink) / <alpha-value>)" },
        contrast: "rgb(var(--contrast) / <alpha-value>)",
        ok: { DEFAULT: "rgb(var(--ok) / <alpha-value>)", strong: "rgb(var(--ok-strong) / <alpha-value>)", soft: "rgb(var(--ok-soft) / <alpha-value>)" },
        info: { DEFAULT: "rgb(var(--info) / <alpha-value>)", soft: "rgb(var(--info-soft) / <alpha-value>)" },
        gold: { DEFAULT: "rgb(var(--gold) / <alpha-value>)", soft: "rgb(var(--gold-soft) / <alpha-value>)" },
      },
      borderRadius: { card: "16px" },
      boxShadow: {
        soft: "0 1px 2px rgb(var(--shadow) / 0.04), 0 8px 24px rgb(var(--shadow) / 0.07)",
        lift: "0 2px 4px rgb(var(--shadow) / 0.06), 0 16px 40px rgb(var(--shadow) / 0.12)",
      },
      fontFamily: { sans: ["\"Manrope Variable\"", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};

export default config;
