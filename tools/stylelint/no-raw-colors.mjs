import stylelint from "stylelint";

const ruleName = "ropesric/no-raw-colors";
const messages = stylelint.utils.ruleMessages(ruleName, {
  rejected: (value) => `Raw colour "${value}" is not allowed; use a var(--color-*) token.`,
});
const COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\([^)]*\)/g;

const rule = (primary) => (root, result) => {
  if (!primary) return;
  const file = (root.source?.input.file ?? "").replace(/\\/g, "/");
  if (file.endsWith("src/styles/tokens.css")) return;
  root.walkDecls((decl) => {
    for (const m of decl.value.matchAll(COLOR)) {
      stylelint.utils.report({
        ruleName,
        result,
        node: decl,
        word: m[0],
        message: messages.rejected(m[0]),
      });
    }
  });
};
rule.ruleName = ruleName;
rule.messages = messages;

export default stylelint.createPlugin(ruleName, rule);
