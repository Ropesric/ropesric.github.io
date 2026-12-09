export default {
  plugins: ["./tools/stylelint/no-raw-colors.mjs"],
  rules: { "ropesric/no-raw-colors": [true, { severity: "error" }] },
  overrides: [{ files: ["**/*.astro"], customSyntax: "postcss-html" }],
};
