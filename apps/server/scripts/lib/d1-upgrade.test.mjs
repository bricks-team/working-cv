import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CURRENT_D1_MIGRATIONS } from "./d1-migration-baseline.mjs";
import { assertD1Schema, createMigrationDatabase, readD1Schema } from "./d1-schema-inventory.mjs";

const encryptedPayload = JSON.stringify({
  ciphertext: "AAAAAAAAAAAAAAAAAAAAAA",
  keyId: "test-v1",
  nonce: "AAAAAAAAAAAAAAAA",
  version: 1,
});

for (let applied = 1; applied < CURRENT_D1_MIGRATIONS.length; applied += 1) {
  test(`preserves existing account and CV data when upgrading after ${CURRENT_D1_MIGRATIONS[applied - 1]}`, () => {
    const database = createMigrationDatabase(CURRENT_D1_MIGRATIONS.slice(0, applied));
    try {
      database.exec(`INSERT INTO user (id, name, email, username) VALUES ('upgrade-user', 'Existing Owner', 'upgrade@example.test', 'upgrade-owner');
        INSERT INTO account (id, account_id, provider_id, user_id) VALUES ('provider-row', 'provider-account', 'google', 'upgrade-user');
        INSERT INTO session (id, expires_at, token, user_id) VALUES ('session-row', 4102444800, 'test-session', 'upgrade-user');`);
      database
        .prepare("INSERT INTO cv_document (user_id, payload, version) VALUES (?, ?, 1)")
        .run("upgrade-user", encryptedPayload);
      database
        .prepare(
          "INSERT INTO public_cv (user_id, payload, version, discoverable) VALUES (?, ?, 1, 1)",
        )
        .run("upgrade-user", JSON.stringify({ profile: { displayName: "Existing Owner" } }));
      for (const migration of CURRENT_D1_MIGRATIONS.slice(applied)) {
        database.exec(readFileSync(new URL(`../../drizzle/${migration}`, import.meta.url), "utf8"));
      }
      assert.equal(
        database.prepare("SELECT payload FROM cv_document WHERE user_id = 'upgrade-user'").get()
          .payload,
        encryptedPayload,
      );
      assert.equal(
        database
          .prepare(
            "SELECT json_extract(payload, '$.profile.displayName') AS name FROM public_cv WHERE user_id = 'upgrade-user'",
          )
          .get().name,
        "Existing Owner",
      );
      assert.equal(
        database
          .prepare("SELECT public_url_enabled FROM public_cv WHERE user_id = 'upgrade-user'")
          .get().public_url_enabled,
        1,
      );
      assert.equal(
        database
          .prepare("SELECT COUNT(*) AS count FROM account WHERE user_id = 'upgrade-user'")
          .get().count,
        1,
      );
      assert.equal(
        database
          .prepare("SELECT COUNT(*) AS count FROM session WHERE user_id = 'upgrade-user'")
          .get().count,
        1,
      );
      assert.deepEqual(database.prepare("PRAGMA foreign_key_check").all(), []);
      assertD1Schema(readD1Schema((sql) => database.prepare(sql).all()));
    } finally {
      database.close();
    }
  });
}
