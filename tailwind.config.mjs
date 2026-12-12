/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,ts,tsx}"],
  theme: {
    container: { center: true, padding: "1.25rem", screens: { "2xl": "1320px" } },
    extend: {
      fontFamily: {
        display: ['"Fraunces"', "Georgia", "serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
      },
      colors: {
        forest: { 800: "#123527", 900: "#0d2a1e", 950: "#081a12" },
        moss: { 200: "#cfe3d4", 300: "#a6c4ae", 400: "#7d9a86" },
        leaf: "#7ee2a8",
        cream: "#f3f1e4",
      },
    },
  },
}
