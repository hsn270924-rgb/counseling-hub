/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        sage: {
          DEFAULT: "#426B53",
          50: "#F1F6F2",
          100: "#E8F0E9",
          200: "#D0E0D4",
          300: "#A9C3B1",
          400: "#6F9680",
          500: "#527C63",
          600: "#426B53",
          700: "#365745",
          800: "#2C463A",
          900: "#293B35",
        },
        mint: "#E8F0E9",
        cream: "#F8F7F2",
        lavender: {
          DEFAULT: "#DCD6F7",
          soft: "#EEEBFB",
          deep: "#5B4FA3",
        },
        ink: {
          DEFAULT: "#293B35",
          soft: "#4B5E57",
          muted: "#7A8A84",
        },
        line: "#E6E4DA",
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "Inter", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "16px",
        ctl: "12px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(41, 59, 53, 0.04), 0 1px 3px rgba(41, 59, 53, 0.04)",
        pop: "0 8px 24px rgba(41, 59, 53, 0.10)",
      },
    },
  },
  plugins: [],
};
