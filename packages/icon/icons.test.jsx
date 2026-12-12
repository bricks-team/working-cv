import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import * as icons from "./src/index";

await Promise.all(
  readdirSync(new URL("./src/components/", import.meta.url)).map(async (file) => {
    if (!file.endsWith(".tsx")) return;
    const entries = Object.entries(await import(`./src/components/${file}`));
    assert.ok(entries.length, file);
    await Promise.all(
      entries.map(async ([name, Component]) => {
        await test(name, () => {
          assert.equal(Reflect.get(icons, name), Component);
          assert.equal(Component.displayName, name);
          const decorative = renderToStaticMarkup(<Component />);
          assert.match(decorative, /^<svg\b/);
          assert.match(decorative, /aria-hidden="true"/);
          assert.match(decorative, /viewBox="[^"]+"/);
          assert.doesNotMatch(decorative, /<(?:image|a|button|foreignObject)\b|data:image/i);
          if (!name.startsWith("Logo")) {
            assert.match(decorative, /(?:fill|stroke)="currentColor"/);
            assert.doesNotMatch(decorative, /(?:fill|stroke)="(?!(?:none|currentColor)")/);
          }
          const labelled = renderToStaticMarkup(
            <Component aria-label="Save" size={31} width={42} className="sample" />,
          );
          assert.match(labelled, /aria-hidden="false"/);
          assert.match(labelled, /aria-label="Save"/);
          assert.match(labelled, /width="42"/);
          assert.match(labelled, /height="31"/);
          assert.match(labelled, /class="sample"/);
          assert.match(
            renderToStaticMarkup(<Component aria-labelledby="title" />),
            /aria-hidden="false"/,
          );
          assert.match(
            renderToStaticMarkup(<Component aria-hidden={false} />),
            /aria-hidden="false"/,
          );
        });
      }),
    );
  }),
);
