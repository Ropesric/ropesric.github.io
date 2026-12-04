/** @type {import('tailwindcss').Config} */
export default {
  content: ["./*.html", "./js/**/*.js"],
  theme: {
    extend: {
      colors: {
        background: "var(--bg)",
        surface: "var(--surface)",
        raised: "var(--surface-raised)",
        foreground: "var(--ink)",
        muted: "var(--muted)",
        faint: "var(--faint)",
        primary: "var(--accent)",
        divider: "var(--line)",
      },
      fontFamily: {
        display: ["Space Grotesk", "DM Sans", "sans-serif"],
        body: ["DM Sans", "system-ui", "sans-serif"],
      },
      maxWidth: {
        site: "var(--container)",
      },
    },
  },
  plugins: [],
};
