import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { findForbiddenWebImports } from "./check-workspace-boundaries.mjs";

describe("findForbiddenWebImports", () => {
  it("rejects server dependencies in web source", () => {
    assert.deepEqual(findForbiddenWebImports('import { getDb } from "~/lib/db";', "page.tsx"), [
      "page.tsx:1:23: forbidden server import ~/lib/db",
    ]);
  });

  it("allows browser clients", () => {
    assert.deepEqual(
      findForbiddenWebImports(
        'import { createAuthClient } from "better-auth/react";',
        "auth-client.ts",
      ),
      [],
    );
  });

  it("allows shared design-system consumers", () => {
    const consumers = [
      "apps/web/src/components/confirm-modal.tsx",
      "apps/web/src/components/error-content.tsx",
      "apps/web/src/components/not-found-content.tsx",
      "apps/web/src/routes/onboarding/-components/username-setup.tsx",
      "apps/web/src/routes/-components/home-content.tsx",
      "apps/web/src/routes/login/-components/login-content.tsx",
    ];

    for (const file of consumers)
      assert.deepEqual(findForbiddenWebImports(readFileSync(file, "utf8"), file), []);
  });

  it("reports every forbidden import in a source file", () => {
    assert.deepEqual(
      findForbiddenWebImports(
        'import db from "~/lib/db";\nimport { schema } from "~/lib/graphql";',
        "route.ts",
      ),
      [
        "route.ts:1:16: forbidden server import ~/lib/db",
        "route.ts:2:24: forbidden server import ~/lib/graphql",
      ],
    );
  });

  it("rejects literal dynamic imports and re-exports, not import-like comments", () => {
    const source =
      "// import 'drizzle-orm';\nimport('drizzle-orm');\nexport * from '../../server/src/auth';";
    assert.deepEqual(findForbiddenWebImports(source, "apps/web/src/page.ts"), [
      "apps/web/src/page.ts:2:8: forbidden server import drizzle-orm",
      "apps/web/src/page.ts:3:15: forbidden server import ../../server/src/auth",
    ]);
  });
});
