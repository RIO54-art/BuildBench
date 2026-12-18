import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        lime: {
          acid: "#ccff00",
          chartreuse: "#bbf43c",
          bright: "#a3e635",
          border: "#84cc16",
          dark: "#4d7c0f",
          subtle: "#f2fce2",
        },
        paper: {
          light: "#ffffff",
          DEFAULT: "#f8faf7",
          warm: "#f4f6f0",
          muted: "#ecefe6",
          dark: "#121711",
        },
        ink: {
          pure: "#0a0c0a",
          primary: "#111411",
          secondary: "#374151",
          muted: "#6b7280",
          border: "#18181b",
          borderLight: "#e5e7eb",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "Fira Code",
          "Consolas",
          "monospace",
        ],
      },
      boxShadow: {
        brutal: "3px 3px 0px 0px #0a0c0a",
        "brutal-sm": "2px 2px 0px 0px #0a0c0a",
        "brutal-lg": "5px 5px 0px 0px #0a0c0a",
        "brutal-lime": "3px 3px 0px 0px #ccff00",
      },
      animation: {
        "pulse-subtle": "pulseSubtle 3s ease-in-out infinite",
      },
      keyframes: {
        pulseSubtle: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.6" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
