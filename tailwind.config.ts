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
        ink: "#15241D",
        "muted-ink": "#5A6A62",
        line: "#DCE4DF",
        sunk: "#F4F7F5",
        surface: "#FFFFFF",
        // Main action colour
        brand: {
          50: "#EDF5F1", 100: "#D7E9E0", 200: "#B0D3C3", 300: "#7FB59E", 400: "#4A9276",
          500: "#24735A", 600: "#125C46", 700: "#0E4938", 800: "#0B392C", 900: "#082A21",
        },
        // Success states share the main green
        emerald: {
          50: "#EDF5F1", 100: "#D7E9E0", 200: "#B0D3C3", 300: "#7FB59E", 400: "#4A9276",
          500: "#24735A", 600: "#125C46", 700: "#0E4938", 800: "#0B392C", 900: "#082A21",
        },
        // Fertility and cycle
        purple: {
          50: "#F5F2F8", 100: "#E9E2EF", 200: "#D2C5DF", 300: "#B29DC6", 400: "#8F74A9",
          500: "#73568F", 600: "#5D4376", 700: "#4A355E", 800: "#372847", 900: "#261B32", 950: "#18111F",
        },
        // Him
        amber: {
          50: "#FBF5E8", 100: "#F6E8C8", 200: "#ECD294", 300: "#DFB75B", 400: "#D19E33",
          500: "#B9821A", 600: "#976710", 700: "#76500F", 800: "#573B0E", 900: "#3C290B",
        },
        // Her
        rose: {
          50: "#FBF0F3", 100: "#F6DEE5", 200: "#ECBBC9", 300: "#DE8FA6", 400: "#CF6283",
          500: "#BC4067", 600: "#9E2F53", 700: "#7E2542", 800: "#5E1C32", 900: "#421424", 950: "#2A0B16",
        },
        slate: {
          50: "#F4F7F5", 100: "#EAEFEC", 200: "#DCE4DF", 300: "#BBC7C0", 400: "#66766E",
          500: "#5A6A62", 600: "#43524A", 700: "#2C3A33", 800: "#15241D", 900: "#0D1813",
        },
      },
      borderRadius: {
        xl: "10px",
        "2xl": "12px",
        "3xl": "16px",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      fontSize: {
        xs: ["13px", "18px"],
      },
      // The markup leans on heavy weights; soften the whole scale here
      fontWeight: {
        semibold: "500",
        bold: "600",
        extrabold: "600",
        black: "700",
      },
      spacing: {
        "4.5": "1.125rem",
      },
      scale: {
        "98": "0.98",
      },
      boxShadow: {
        sm: "0 1px 2px rgb(21 36 29 / 0.05)",
        md: "0 2px 6px rgb(21 36 29 / 0.08)",
        lg: "0 6px 18px rgb(21 36 29 / 0.10)",
      },
    },
  },
  plugins: [],
};
export default config;
