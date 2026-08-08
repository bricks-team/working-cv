import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkWorkspaceBoundaries,
  findForbiddenWebImports,
} from "./check-workspace-boundaries.mjs";

describe("findForbiddenWebImports", () => {
  it("rejects server dependencies in web source", () => {
    assert.deepEqual(findForbiddenWebImports('import { getDb } from "~/lib/db";', "page.tsx"), [
      "page.tsx: forbidden server import ~/lib/db",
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

    assert.deepEqual(checkWorkspaceBoundaries(consumers), []);
  });

  it("reports every forbidden import in a source file", () => {
    assert.deepEqual(
      findForbiddenWebImports(
        'import db from "~/lib/db";\nimport { schema } from "~/lib/graphql";',
        "route.ts",
      ),
      [
        "route.ts: forbidden server import ~/lib/db",
        "route.ts: forbidden server import ~/lib/graphql",
      ],
    );
  });

  it("ignores tracked files removed in the working tree", () => {
    assert.deepEqual(checkWorkspaceBoundaries(["apps/web/src/removed.ts"]), []);
  });
});
