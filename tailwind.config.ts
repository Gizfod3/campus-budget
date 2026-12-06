import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1rem" },
    extend: {
      fontFamily: { sans: ["var(--font-inter)", "system-ui", "sans-serif"] },
      colors: {
        primary: { DEFAULT: "#6366F1", 50: "#EEF2FF", 100: "#E0E7FF", 200: "#C7D2FE", 400: "#818CF8", 500: "#6366F1", 600: "#4F46E5", 700: "#4338CA", 900: "#312E81" },
        emerald: { DEFAULT: "#10B981", 50: "#ECFDF5", 400: "#34D399", 500: "#10B981", 600: "#059669", 700: "#047857" },
        danger: "#EF4444",
        warning: "#F59E0B",
        bg: "rgb(var(--bg) / <alpha-value>)",
        card: "rgb(var(--card) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        fg: "rgb(var(--fg) / <alpha-value>)",
        sub: "rgb(var(--sub) / <alpha-value>)",
      },
      borderRadius: { card: "22px", btn: "14px" },
      boxShadow: {
        soft: "0 1px 2px rgba(16,24,40,.04), 0 4px 16px -4px rgba(16,24,40,.06)",
        lift: "0 2px 4px rgba(16,24,40,.04), 0 16px 32px -12px rgba(16,24,40,.14)",
        wallet: "0 20px 40px -16px rgba(79,70,229,.55)",
      },
      transitionDuration: { DEFAULT: "200ms" },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(100%)" } },
      },
      animation: { shimmer: "shimmer 1.4s infinite" },
    },
  },
  plugins: [],
};
export default config;
