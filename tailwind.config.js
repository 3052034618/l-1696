/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        primary: "#FF8C42",
        success: "#4CAF82",
        warning: "#FF6B35",
        info: "#5B8DEF",
        danger: "#EF4444",
        "bg-warm": "#FFFBF5",
        "bg-cream": "#FFF5EB",
      },
      fontFamily: {
        display: ["Quicksand", "sans-serif"],
        body: ['"Noto Sans SC"', "sans-serif"],
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.5rem",
        "6xl": "3rem",
      },
      boxShadow: {
        card: "0 4px 20px rgba(255, 140, 66, 0.12)",
        "card-hover": "0 8px 32px rgba(255, 140, 66, 0.2)",
        soft: "0 2px 12px rgba(0, 0, 0, 0.06)",
        glow: "0 0 24px rgba(255, 140, 66, 0.35)",
      },
    },
  },
  plugins: [],
};
