import type { Config } from "tailwindcss";
import colors from "tailwindcss/colors";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        // Named surfaces and text used across every page
        ink: "#1F2937",
        "muted-ink": "#6B7280",
        line: "#F3E6E2",
        sunk: "#FBF7F5",
        surface: "#FFFFFF",
        // Main buttons, always with white text. globals.css adds the fade to orange
        candy: "#E11D48",
        // Her: rose
        blush: { DEFAULT: "#FFD9DF", deep: "#FDA4AF" },
        berry: "#9F1239",
        // Him: orange
        honey: { DEFAULT: "#FFDDB8", deep: "#FDB565" },
        umber: "#7C2D12",
        // Anything finished: green
        mint: { DEFAULT: "#CFF5E1", deep: "#6EE7B7" },
        leaf: "#065F46",
        // Main accent
        brand: { 50: "#FFF1F2", 100: "#FFE4E6", 200: "#FECDD3", 300: "#FDA4AF", 400: "#FB7185", 500: "#F43F5E", 600: "#E11D48", 700: "#BE123C", 800: "#9F1239", 900: "#881337" },
        // Tailwind's own shades, with the text steps dark enough to read
        emerald: { ...colors.emerald, 600: "#047857", 700: "#065F46" },
        amber: { ...colors.amber, 600: "#B45309", 700: "#92400E" },
        slate: { ...colors.slate, 400: "#6B7688" },
      },
      borderRadius: {
        xl: "14px",
        "2xl": "18px",
        "3xl": "26px",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      fontSize: {
        xs: ["13px", "18px"],
      },
      // The markup leans on heavy weights; even out the scale here
      fontWeight: {
        semibold: "600",
        bold: "700",
        extrabold: "800",
        black: "800",
      },
      spacing: {
        "4.5": "1.125rem",
      },
      scale: {
        "98": "0.98",
      },
      // The old BetterHalf colour, the same as on the app icon
      backgroundImage: {
        sunset: "linear-gradient(45deg, #F43F5E, #F59E0B)",
      },
      boxShadow: {
        sm: "0 1px 2px rgb(190 60 50 / 0.05)",
        md: "0 2px 6px rgb(190 60 50 / 0.08)",
        lg: "0 6px 18px rgb(190 60 50 / 0.10)",
      },
    },
  },
  plugins: [],
};
export default config;
