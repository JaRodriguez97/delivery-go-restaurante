/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,ts,scss}"],
  darkMode: "class",
  // Preflight desactivado para no sobrescribir el theming de Ionic.
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        primary: "#de2817",
        "primary-dark": "#b01f12",
        "primary-hover": "#c41f10",
        success: "#22c55e",
        pending: "#f59e0b",
        danger: "#ef4444",
        "background-light": "#f8f6f6",
        "background-dark": "#211211",
        "card-dark": "#2a1a19",
        "secondary-text": "#886663",
        "neutral-surface": "#ffffff",
        "neutral-dark-surface": "#2d1a19",
        // Aliases usados en los templates de pantallas
        "surface-light": "#ffffff",
        "surface-dark": "#2d1a18",
        "text-main": "#181211",
        "text-muted": "#6b5d5b",
        "text-main-dark": "#e8e6e6",
        "text-muted-dark": "#b0a8a7",
        "status-green": "#10b981",
        "status-red": "#ef4444",
      },
      fontFamily: {
        sans: ["Work Sans", "Noto Sans", "sans-serif"],
        display: ["Work Sans", "Noto Sans", "sans-serif"],
        segoe: ["Segoe UI Black", "Segoe UI", "Work Sans", "sans-serif"],
      },
      borderRadius: {
        subtle: "6px",
      },
      boxShadow: {
        soft: "0 4px 20px -2px rgba(0, 0, 0, 0.05)",
        card: "0 2px 12px rgba(0, 0, 0, 0.06)",
      },
    },
  },
  plugins: [],
};
