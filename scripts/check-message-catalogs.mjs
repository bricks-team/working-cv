import messageFormat from "@inlang/plugin-message-format";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export async function checkCatalogs(files, baseLocale) {
  const catalogs = new Map(
    await Promise.all(
      Array.from(
        Map.groupBy(files, (file) => file.locale),
        async ([locale, localeFiles]) => {
          const { bundles, variants } = await messageFormat.importFiles({ files: localeFiles });
          const parameters = new Map(
            bundles.map((bundle) => [
              bundle.id,
              new Set(
                bundle.declarations
                  .filter((item) => item.type === "input-variable")
                  .map((item) => item.name),
              ),
            ]),
          );
          for (const variant of variants) {
            for (const part of variant.pattern) {
              if (part.type === "markup-start" || part.type === "markup-standalone")
                parameters.get(variant.messageBundleId).add("#" + part.name);
            }
          }
          return [locale, { parameters, paths: localeFiles.map((file) => file.path).join(", ") }];
        },
      ),
    ),
  );
  const base = catalogs.get(baseLocale);
  if (!base) throw new Error(`Missing base locale catalog: ${baseLocale}`);
  const violations = [];
  for (const [locale, catalog] of catalogs) {
    if (locale === baseLocale) continue;
    for (const [key, expected] of base.parameters) {
      const actual = catalog.parameters.get(key);
      if (!actual) violations.push(`${catalog.paths}: Missing message: ${key}`);
      else if (actual.size !== expected.size || [...expected].some((name) => !actual.has(name))) {
        violations.push(
          `${catalog.paths}: Different parameters for ${key}: expected {${[...expected].toSorted((left, right) => left.localeCompare(right)).join(", ")}}, found {${[...actual].toSorted((left, right) => left.localeCompare(right)).join(", ")}}`,
        );
      }
    }
    for (const key of catalog.parameters.keys()) {
      if (!base.parameters.has(key)) violations.push(`${catalog.paths}: Extra message: ${key}`);
    }
  }
  return violations;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("../apps/web/", import.meta.url));
  const settings = JSON.parse(readFileSync(resolve(root, "project.inlang/settings.json"), "utf8"));
  const { devDependencies } = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  );
  const plugin = "@inlang/plugin-message-format";
  const modules = settings.modules.filter((source) => source.includes(plugin + "@"));
  if (
    !/^\d+\.\d+\.\d+$/.test(devDependencies[plugin]) ||
    modules.length !== 1 ||
    !new URL(modules[0]).pathname.includes(plugin + "@" + devDependencies[plugin] + "/")
  ) {
    throw new Error("Pin the same Inlang message format version for web and catalog validation");
  }
  const files = (await messageFormat.toBeImportedFiles({ settings })).map((file) => ({
    ...file,
    content: readFileSync(resolve(root, file.path)),
  }));
  const violations = await checkCatalogs(files, settings.baseLocale);
  for (const violation of violations) console.error(violation);
  if (violations.length) process.exitCode = 1;
  else console.log("Message catalog keys and parameters match.");
}
