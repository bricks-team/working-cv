import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { executeD1, runWrangler } from "./lib/d1-test-harness.mjs";
import { assertD1SchemaInventory, D1_SCHEMA_INVENTORY_QUERY } from "./lib/d1-schema-inventory.mjs";

const serverRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const persistTo = mkdtempSync(resolve(tmpdir(), "working-cv-d1-"));

try {
  runWrangler(serverRoot, persistTo, ["d1", "migrations", "apply", "working-cv-db"]);

  assertD1SchemaInventory(executeD1(serverRoot, persistTo, D1_SCHEMA_INVENTORY_QUERY));

  executeD1(
    serverRoot,
    persistTo,
    `INSERT INTO user (id, name, email, email_verified, username) VALUES ('user-1', 'Test User', 'test@example.com', 1, 'test-user');
     INSERT INTO session (id, expires_at, token, user_id) VALUES ('session-1', 4102444800, 'token-1', 'user-1');
     INSERT INTO account (id, account_id, provider_id, user_id) VALUES ('account-1', 'provider-account', 'github', 'user-1');
     INSERT INTO encrypted_cv_document (id, user_id, algorithm, ciphertext, nonce, schema_version, version) VALUES ('document-1', 'user-1', 'AES-256-GCM', 'ciphertext', 'nonce', 1, 1);
     INSERT INTO public_cv (id, user_id, payload, version) VALUES ('public-1', 'user-1', '{}', 1);
     INSERT INTO account_recovery_key (id, user_id, algorithm, ciphertext, nonce, version) VALUES ('recovery-1', 'user-1', 'AES-256-GCM', 'ciphertext', 'nonce', 1);`,
  );

  const counts = executeD1(
    serverRoot,
    persistTo,
    `SELECT
       (SELECT COUNT(*) FROM session) AS sessions,
       (SELECT COUNT(*) FROM account) AS accounts,
       (SELECT COUNT(*) FROM encrypted_cv_document) AS documents,
       (SELECT COUNT(*) FROM public_cv) AS public_cvs,
       (SELECT COUNT(*) FROM account_recovery_key) AS recovery_keys;`,
  )[0];
  assert.deepEqual(counts, {
    sessions: 1,
    accounts: 1,
    documents: 1,
    public_cvs: 1,
    recovery_keys: 1,
  });

  const publicLookupPlan = executeD1(
    serverRoot,
    persistTo,
    `EXPLAIN QUERY PLAN
     SELECT public_cv.payload, public_cv.version, user.id
     FROM user
     INNER JOIN public_cv ON public_cv.user_id = user.id
     WHERE user.username = 'test-user'
     LIMIT 1;`,
  ).map(({ detail }) => detail);
  assert(publicLookupPlan.some((detail) => detail.includes("user_username_unique")));
  assert(publicLookupPlan.some((detail) => detail.includes("public_cv_user_id_unique")));

  assert.throws(() =>
    executeD1(
      serverRoot,
      persistTo,
      "INSERT INTO user (id, name, email, email_verified) VALUES ('user-2', 'Duplicate', 'test@example.com', 0);",
    ),
  );
  assert.throws(() =>
    executeD1(
      serverRoot,
      persistTo,
      "INSERT INTO encrypted_cv_document (id, user_id, algorithm, ciphertext, nonce, schema_version, version) VALUES ('document-2', 'user-1', 'AES-256-GCM', 'ciphertext', 'nonce', 1, 1);",
    ),
  );

  executeD1(serverRoot, persistTo, "DELETE FROM user WHERE id = 'user-1';");
  const cascaded = executeD1(
    serverRoot,
    persistTo,
    `SELECT
       (SELECT COUNT(*) FROM session) AS sessions,
       (SELECT COUNT(*) FROM account) AS accounts,
       (SELECT COUNT(*) FROM encrypted_cv_document) AS documents,
       (SELECT COUNT(*) FROM public_cv) AS public_cvs,
       (SELECT COUNT(*) FROM account_recovery_key) AS recovery_keys;`,
  )[0];
  assert.deepEqual(cascaded, {
    sessions: 0,
    accounts: 0,
    documents: 0,
    public_cvs: 0,
    recovery_keys: 0,
  });
} finally {
  rmSync(persistTo, { force: true, recursive: true });
}
