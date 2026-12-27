import { globSync, readFileSync, writeFileSync } from "node:fs";
import { parse } from "postcss";

const tokens = new URL("../packages/design-system/tokens/", import.meta.url);
const output = new URL("../packages/design-system/src/theme-class-groups.gen.ts", import.meta.url);
const theme = { spacing: new Set(), text: new Set() };

for (const file of globSync("*.css", { cwd: tokens })) {
  const source = new URL(file, tokens);
  parse(readFileSync(source, "utf8"), { from: source.pathname }).walkDecls((decl) => {
    const { group, name } =
      decl.prop.match(/^--(?<group>spacing|text)-(?<name>[\w-]+)$/)?.groups ?? {};
    if (group && name && !name.includes("--")) {
      theme[group].add(name);
    }
  });
}

const declarations = Object.entries(theme).map(([group, names]) => {
  const constant = group === "spacing" ? "themeSpacing" : "themeText";
  const lines = [...names]
    .toSorted((left, right) => left.localeCompare(right, "en"))
    .map((name) => `  ${JSON.stringify(name)},\n`)
    .join("");
  return `export const ${constant} = ${lines ? `[\n${lines}]` : "[]"} as const;\n`;
});
const generated = declarations.join("\n");

if (process.argv.includes("--check")) {
  if (readFileSync(output, "utf8") !== generated) {
    throw new Error(
      "Design-system class groups are stale. Run bun run codegen and commit the result.",
    );
  }
} else {
  writeFileSync(output, generated);
}
