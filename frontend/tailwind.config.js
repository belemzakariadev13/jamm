/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        "primary-dark": "#001D25",
        "primary-blue": "#104064",
        "accent-gold": "#D4AF37",
        "background-light": "#F8F9FC",
        "background-dark": "#121a20",
        "card-border": "#E2E8F0",
        primary: "#104065",
        secondary: "#B6A10F",
        sidebar: "#001D25",
      },
      fontFamily: {
        body: ["DM Sans", "sans-serif"],
        sans: ["DM Sans", "sans-serif"],
        display: ["Space Grotesk", "sans-serif"],
      },
      borderRadius: {
        DEFAULT: "0.5rem",
        lg: "1rem",
        xl: "1.5rem",
        full: "9999px"
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/container-queries'),
  ],
}