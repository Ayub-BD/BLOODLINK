import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          red: "#E63946",
          "red-deep": "#C1121F",
          navy: "#14213D",
          pink: "#FFF0F1",
          coral: "#FF6B6B",
        },
        success: "#16A34A",
        warning: "#F59E0B",
        danger: "#DC2626",
        bg: "#F8FAFC",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Poppins", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "hero-glow": "radial-gradient(circle at 20% 20%, rgba(230,57,70,0.15), transparent 40%), radial-gradient(circle at 80% 60%, rgba(20,33,61,0.10), transparent 50%)",
        "card-glow": "linear-gradient(135deg, rgba(255,255,255,0.9), rgba(255,240,241,0.7))",
      },
      boxShadow: {
        soft: "0 10px 30px -10px rgba(20,33,61,0.15)",
        card: "0 8px 28px -12px rgba(20,33,61,0.18)",
        glow: "0 0 30px -8px rgba(230,57,70,0.45)",
      },
      borderRadius: {
        xl2: "1.5rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(0.95)", opacity: "0.6" },
          "70%": { transform: "scale(1.2)", opacity: "0" },
          "100%": { opacity: "0" },
        },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s ease-out both",
        "pulse-ring": "pulse-ring 1.8s ease-out infinite",
        float: "float 6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
