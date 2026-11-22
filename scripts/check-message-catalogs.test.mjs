import assert from "node:assert/strict";
import test from "node:test";
import { checkCatalogs } from "./check-message-catalogs.mjs";

test("checks missing, extra, and renamed parameters and allows translation order", async () => {
  const en = {
    range: "{from} to {to}",
    agreement: "{#link}Terms{/link} for {user}",
    missing: "Missing",
    item: "{count} items",
    inbox: {
      count: [
        {
          declarations: ["input count", "local plural = count: plural"],
          selectors: ["plural"],
          match: { "plural=one": "One message", "plural=other": "{count} messages" },
        },
      ],
    },
  };
  const es = {
    range: "{to} y {from}",
    agreement: "{user}: {#link}Terms{/link}",
    extra: "Extra",
    item: "{total} items",
    inbox: { count: "{count} mensajes" },
  };
  assert.deepEqual(
    await checkCatalogs(
      Object.entries({ en, es }).map(([locale, messages]) => ({
        locale,
        path: `${locale}.json`,
        content: Buffer.from(JSON.stringify(messages)),
      })),
      "en",
    ),
    [
      "es.json: Missing message: missing",
      "es.json: Different parameters for item: expected {count}, found {total}",
      "es.json: Extra message: extra",
    ],
  );
});
