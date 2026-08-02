export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-enum": [2, "always", ["web", "server", "ui", "icon", "typescript-config", "root"]],
    "scope-empty": [2, "never"],
  },
};
