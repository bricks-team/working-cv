import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { graphql } from "graphql";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { createCvDocumentCipher } from "../apps/server/src/cv-document-crypto.ts";
import { ownerData } from "../apps/server/src/db/owner-data.ts";
import { cvVariant } from "../apps/server/src/db/schema.ts";
import { createGraphQLHandler } from "../apps/server/src/graphql/handler.ts";
import { checkGraphQLRequest } from "../apps/server/src/graphql/request-limits.ts";
import { schema } from "../apps/server/src/graphql/schema.ts";
import username from "../apps/web/src/__generated__/DashboardEditorChangeUsernameMutation.graphql.ts";
import locale from "../apps/web/src/__generated__/DashboardEditorSetPreferredLocaleMutation.graphql.ts";

const migrationRoot = new URL("../apps/server/drizzle/", import.meta.url);
const migrations = readdirSync(migrationRoot)
  .filter((file) => file.endsWith(".sql"))
  .toSorted()
  .map((file) => readFileSync(new URL(file, migrationRoot), "utf8"))
  .join("\n");

await test("normalized-updates", () => {
  for (const [mutation, changed] of [
    [username, "username"],
    [locale, "preferredLocale"],
  ]) {
    const fields = new Set(
      mutation.operation.selections.flatMap((selection) =>
        selection.selections.map((field) => field.name),
      ),
    );
    assert.ok(fields.has("id"));
    assert.ok(fields.has(changed));
  }
});

await test("owner-identity", async () => {
  const sqlite = new Database(":memory:");
  try {
    sqlite.exec(migrations);
    sqlite.exec(`INSERT INTO user(id,name,email,image,preferred_locale,username) VALUES
        ('alice','Alice','a@example.test','portrait','ko','alice'),
        ('bob','Bob','b@example.test',NULL,'en','bob');
      INSERT INTO cv_variant(id,user_id,name,locale,payload,version) VALUES ('chosen','alice','Selected','ko','private',1);
      UPDATE user SET publication_resume_id='chosen' WHERE id='alice';
      INSERT INTO public_cv(user_id,payload,version,document_revision,public_url_enabled,discoverable)
      VALUES ('alice','published',1,4,1,0),('bob','hidden',1,2,0,0);`);
    let reads = 0;
    const db = drizzle(sqlite, {
      logger: {
        logQuery(sql) {
          if (/^select\b/i.test(sql)) reads++;
        },
      },
    });
    const published = await graphql({
      schema,
      source: `{
        live: cvByUsername(username:"alice") { publicSnapshot { payload } document { payload } shareToken preferredLocale publicationResumeId }
        hidden: cvByUsername(username:"bob") { publicSnapshot { payload } }
      }`,
      contextValue: { db, userId: null, bindings: { OAUTH_KV: { get: async () => null } } },
    });
    assert.equal(published.errors, undefined);
    assert.equal(published.data.hidden, null);
    assert.equal(published.data.live.publicSnapshot.payload, "published");
    for (const field of ["document", "shareToken", "preferredLocale", "publicationResumeId"])
      assert.equal(published.data.live[field], null, field);
    const contextValue = { db, userId: "alice" };
    const fields = "id username avatarUrl preferredLocale publicationResumeId";
    reads = 0;
    const owner = await graphql({ schema, source: `{viewer{${fields}}}`, contextValue });
    assert.equal(owner.errors, undefined);
    assert.equal(reads, 1, "viewer must reuse the loaded profile");
    const { viewer } = owner.data;
    assert.equal(viewer.username, "alice");
    assert.equal(viewer.avatarUrl, "portrait");
    assert.equal(viewer.preferredLocale, "ko");
    assert.equal(viewer.publicationResumeId, "chosen");
    const refetch = {
      schema,
      source: `query($id: ID!) {node(id:$id){... on Cv {${fields}}}}`,
      variableValues: { id: viewer.id },
    };
    reads = 0;
    const ownNode = await graphql({ ...refetch, contextValue });
    assert.equal(ownNode.errors, undefined);
    assert.deepEqual(ownNode.data.node, viewer);
    assert.equal(reads, 1, "node refetch must reuse the loaded profile");
    await Promise.all(
      ["bob", null].map(async (userId) => {
        const result = await graphql({ ...refetch, contextValue: { db, userId } });
        assert.equal(result.errors, undefined);
        assert.equal(result.data.node, null);
      }),
    );
    const partial = await graphql({
      schema,
      source: `mutation {unpublishCv{${fields}}}`,
      contextValue,
    });
    assert.equal(partial.errors, undefined);
    assert.deepEqual(partial.data.unpublishCv, viewer);
    const changes = await graphql({
      schema,
      source: `mutation {setPreferredLocale(locale:"ja") {id locale:preferredLocale}}`,
      contextValue,
    });
    assert.equal(changes.errors, undefined);
    assert.equal(changes.data.setPreferredLocale.id, viewer.id);
    assert.equal(changes.data.setPreferredLocale.locale, "ja");
    sqlite.exec("DELETE FROM user WHERE id='alice'");
    const removed = await graphql({ ...refetch, contextValue: { ...contextValue } });
    assert.equal(removed.errors, undefined);
    assert.equal(removed.data.node, null, "a deleted owner cannot resolve to a phantom node");
  } finally {
    sqlite.close();
  }
});

await test("request-limits", () => {
  const request = { query: locale.params.text };
  assert.doesNotThrow(() => checkGraphQLRequest(request));
  assert.throws(() => checkGraphQLRequest([request, request]), /single GraphQL request/);
  assert.throws(
    () =>
      checkGraphQLRequest({
        query:
          'mutation { a:setPreferredLocale(locale:"en"){id} ...Other } fragment Other on Mutation { b:setPreferredLocale(locale:"ko"){id} }',
      }),
    /one mutation field/,
  );
});

await test("private-responses", async () => {
  const handle = createGraphQLHandler({});
  await Promise.all(
    [
      ["{", 400],
      [" ".repeat(2_000_001), 413],
      [
        JSON.stringify({
          query: "{" + Array.from({ length: 21 }, (_, i) => `a${i}:viewer{id}`).join(" ") + "}",
        }),
        200,
      ],
      [JSON.stringify({ query: "{viewer{" + "id ".repeat(101) + "}}" }), 200],
    ].map(async ([body, status]) => {
      const response = await handle(
        new Request("http://localhost/api/graphql", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body,
        }),
      );
      assert.equal(response.status, status);
      assert.match(response.headers.get("cache-control"), /\bprivate\b/);
      assert.match(response.headers.get("cache-control"), /\bno-store\b/);
      if (status === 200)
        assert.match((await response.json()).errors[0].message, /too many (?:aliases|selections)/);
    }),
  );
});

await test("private-resume", async () => {
  const sqlite = new Database(":memory:");
  try {
    sqlite.exec(migrations);
    sqlite.exec(`INSERT INTO user(id,name,email) VALUES ('alice','Alice','a@example.test'),('bob','Bob','b@example.test');
      INSERT INTO cv_variant(id,user_id,name,locale,payload,version) VALUES ('selected','alice','Private','ko','secret',1);`);
    const db = drizzle(sqlite, { schema: { cvVariant } });
    await Promise.all(
      ["alice", "bob"].map(async (userId) => {
        const result = await graphql({
          schema,
          source: '{cvVariant(id:"selected"){id name}}',
          contextValue: { db, userId },
        });
        assert.equal(result.errors, undefined);
        if (userId === "alice") assert.equal(result.data.cvVariant.name, "Private");
        else assert.equal(result.data.cvVariant, null);
      }),
    );
    const document = createEmptyCvDocument();
    const alice = ownerData({ db, userId: "alice" });
    const bob = ownerData({ db, userId: "bob" });
    const cipher = await createCvDocumentCipher({
      activeKeyId: "v1",
      keys: { v1: Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url") },
    });
    const encrypted = await cipher.encrypt(JSON.stringify(document), "alice", 1);
    assert.equal(await bob.saveDocument(encrypted, document, 1, "web", "selected"), false);
    assert.equal(await alice.saveDocument(encrypted, document, 1, "web", "selected"), true);
    assert.equal(await alice.saveDocument("stale", document, 1, "web", "selected"), false);
    const stored = await alice.variant("selected");
    assert.equal(stored.payload, encrypted);
    assert.equal(stored.revision, 2);
    assert.equal(await bob.setPublicationResume("selected", null, null), false);
    assert.equal(await alice.setPublicationResume("selected", null, null), true);
    assert.equal(sqlite.query("SELECT count(*) AS total FROM public_cv").get().total, 0);
    const snapshot = {
      payload: JSON.stringify(document),
      version: 1,
      documentRevision: 2,
      displayName: null,
      headline: null,
      location: null,
      updatedAt: new Date(),
    };
    assert.equal(
      await alice.publish({ ...snapshot, documentRevision: 1 }, document, true, null, "selected"),
      false,
    );
    assert.equal(await alice.publish(snapshot, document, true, null, "selected"), true);
    assert.equal(await alice.setPublicationResume(null, "selected", null), false);
    assert.equal((await alice.profile()).publicationResumeId, "selected");
    assert.equal(await alice.syncPublication(snapshot, document, "stale-token", "selected"), false);
  } finally {
    sqlite.close();
  }
});
