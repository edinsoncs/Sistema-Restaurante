import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}", "./lib/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#15120f",
        cream: "#fbf7f1",
        saffron: "#eab308",
        "saffron-deep": "#a16207",
        ember: "#dc2626"
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        display: ["var(--font-display)", "ui-serif", "Georgia", "serif"]
      },
      boxShadow: {
        soft: "0 20px 70px rgba(33, 24, 13, 0.12)",
        card: "0 1px 2px rgba(33, 24, 13, 0.04), 0 8px 24px -12px rgba(33, 24, 13, 0.18)"
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        },
        pop: {
          "0%": { opacity: "0", transform: "scale(0.5)" },
          "60%": { opacity: "1", transform: "scale(1.08)" },
          "100%": { transform: "scale(1)" }
        },
        ring: {
          "0%": { opacity: "0.7", transform: "scale(1)" },
          "100%": { opacity: "0", transform: "scale(1.8)" }
        }
      },
      animation: {
        "fade-up": "fade-up 0.45s cubic-bezier(0.22, 1, 0.36, 1) both",
        pop: "pop 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.1s both",
        ring: "ring 1.4s cubic-bezier(0.22, 1, 0.36, 1) 0.35s both"
      }
    }
  },
  plugins: []
};

export default config;
