import type { Config } from "tailwindcss";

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
        ink: "#4A3226",
        "muted-ink": "#846553",
        line: "#FBE2D2",
        sunk: "#FFF9F4",
        surface: "#FFFFFF",
        // Pastel fills, always paired with the dark text next to them
        candy: { DEFAULT: "#FFD3B3", deep: "#FFC398" },
        cocoa: "#74390F",
        blush: { DEFAULT: "#FFCBDA", deep: "#FFB5CC" },
        berry: "#7D2349",
        mint: { DEFAULT: "#BDEBD0", deep: "#A2DFBB" },
        leaf: "#1F5A3C",
        // Main accent: peach
        brand: { 50: "#FFF8F2", 100: "#FFECDD", 200: "#FFDDC4", 300: "#FFC79F", 400: "#F7A56C", 500: "#D9772F", 600: "#A85417", 700: "#8A4412", 800: "#6B3510", 900: "#4E270C" },
        // Him, and anything finished: mint green
        emerald: { 50: "#F1FBF5", 100: "#E0F6E9", 200: "#C4EDD4", 300: "#9CDDB6", 400: "#62BC8B", 500: "#3E9A6B", 600: "#28774F", 700: "#1F6040", 800: "#1A4B33", 900: "#123524" },
        // Her
        rose: { 50: "#FFF3F7", 100: "#FFE4EC", 200: "#FFCDDC", 300: "#FFB0C8", 400: "#F587AA", 500: "#E0608B", 600: "#B83C69", 700: "#962E55", 800: "#742343", 900: "#531830", 950: "#330E1D" },
        // Late and waiting: honey
        amber: { 50: "#FFF9EC", 100: "#FFF0CF", 200: "#FFE2A3", 300: "#FBCF74", 400: "#EDB549", 500: "#CF922A", 600: "#966512", 700: "#77500F", 800: "#593C0D", 900: "#3E2A0A" },
        // Cycle and fertility: lavender
        purple: { 50: "#F9F6FE", 100: "#F0EAFB", 200: "#E0D5F6", 300: "#C9B7EC", 400: "#AB93DB", 500: "#8E73C4", 600: "#7053A6", 700: "#5A4287", 800: "#443266", 900: "#302349", 950: "#1F162F" },
        // Neutrals with a hint of pink
        slate: { 50: "#FFFAF6", 100: "#FCF0E7", 200: "#F7E3D5", 300: "#E3C9B7", 400: "#93725E", 500: "#846553", 600: "#6A4E3F", 700: "#573D30", 800: "#4A3226", 900: "#35231A" },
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
      boxShadow: {
        sm: "0 1px 2px rgb(168 84 23 / 0.05)",
        md: "0 2px 6px rgb(168 84 23 / 0.08)",
        lg: "0 6px 18px rgb(168 84 23 / 0.10)",
      },
    },
  },
  plugins: [],
};
export default config;
