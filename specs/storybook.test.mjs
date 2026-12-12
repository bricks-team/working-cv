import assert from "node:assert/strict";
import { test } from "node:test";
import preview from "../docs/storybook/.storybook/preview.ts";

await test("theme-restoration", () => {
  for (const previous of [null, "light", "dark"]) {
    const attributes = new Map();
    if (previous !== null) attributes.set("data-theme", previous);
    const documentElement = {
      getAttribute: (name) => attributes.get(name) ?? null,
      setAttribute: (name, value) => attributes.set(name, value),
      removeAttribute: (name) => attributes.delete(name),
    };
    const cleanup = preview.beforeEach({
      canvasElement: { ownerDocument: { documentElement } },
      parameters: { theme: "dark" },
    });
    assert.equal(documentElement.getAttribute("data-theme"), "dark");
    cleanup?.();
    assert.equal(documentElement.getAttribute("data-theme"), previous);
  }
});
