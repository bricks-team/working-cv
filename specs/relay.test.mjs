import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { Database } from "bun:sqlite";
import { graphql } from "graphql";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { createAvatarHandler } from "../apps/server/src/media/avatar/handler.ts";
import { createAvatarLifecycle } from "../apps/server/src/media/avatar/lifecycle.ts";
import {
  AvatarConflictError,
  updateAvatar,
  uploadCvImage,
} from "../apps/web/src/lib/browser-api/client.ts";
import { recordAccountDeletion } from "../apps/server/src/account/deletion-ledger.ts";
import { isActiveUser } from "../apps/server/src/auth/auth.ts";
import { createCvDocumentCipher } from "../apps/server/src/cv/document-crypto.ts";
import {
  createCvImageHandler,
  createRuntimeCvImageHandler,
  isRuntimeCvImageReferenced,
} from "../apps/server/src/media/cv-image/handler.ts";
import {
  createCvImageLifecycle,
  getCvImage,
  getReadableCvImage,
} from "../apps/server/src/media/cv-image/lifecycle.ts";
import { sourceDomain, viewDimensions } from "../apps/server/src/analytics/cv-view-dimensions.ts";
import { createCvViewHandler } from "../apps/server/src/analytics/cv-views.ts";
import { ownerData } from "../apps/server/src/db/owner-data.ts";
import { getDb } from "../apps/server/src/db/index.ts";
import { createGraphQLHandler } from "../apps/server/src/graphql/handler.ts";
import { checkGraphQLRequest } from "../apps/server/src/graphql/request-limits.ts";
import { schema } from "../apps/server/src/graphql/schema.ts";
import username from "../apps/web/src/__generated__/DashboardEditorChangeUsernameMutation.graphql.ts";
import locale from "../apps/web/src/__generated__/DashboardEditorSetPreferredLocaleMutation.graphql.ts";
import dashboard from "../apps/web/src/__generated__/DashboardQuery.graphql.ts";
import insights from "../apps/web/src/__generated__/InsightsRouteQuery.graphql.ts";
import selectSource from "../apps/web/src/__generated__/PublicationSourceSetMutation.graphql.ts";
import createResume from "../apps/web/src/__generated__/ResumeSelectorCreateMutation.graphql.ts";
import publish from "../apps/web/src/__generated__/useCvMutationsPublishMutation.graphql.ts";
import save from "../apps/web/src/__generated__/useCvMutationsSaveMutation.graphql.ts";

const migrationRoot = new URL("../apps/server/drizzle/", import.meta.url);
const migrations = readdirSync(migrationRoot)
  .filter((file) => file.endsWith(".sql"))
  .toSorted()
  .map((file) => readFileSync(new URL(file, migrationRoot), "utf8"))
  .join("\n");

function testDatabase(sqlite, onQuery) {
  return getDb({
    prepare(sql) {
      const statement = sqlite.query(sql);
      return {
        bind(...params) {
          onQuery?.(sql);
          return {
            raw: () => statement.values(...params),
            run: () => statement.run(...params),
            all: () => ({ results: statement.all(...params) }),
          };
        },
      };
    },
    batch: sqlite.transaction((statements) => statements.map((statement) => statement.all())),
  });
}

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

await test("owner-avatar", async () => {
  const sqlite = new Database(":memory:");
  const userId = "alice";
  const originalFetch = globalThis.fetch;
  const previousOrigin = process.env.VITE_SERVER_URL;
  try {
    sqlite.exec(migrations);
    sqlite.query("INSERT INTO user(id,name,email) VALUES (?,'Alice','a@example.test')").run(userId);
    const db = testDatabase(sqlite);
    const objects = new Set();
    let reads = 0;
    const bucket = {
      put: async (key) => objects.add(key),
      delete: async (key) => objects.delete(key),
      get: async () => {
        reads++;
        return { body: "image", writeHttpMetadata() {} };
      },
    };
    const ledger = new Map();
    const bindings = {
      DB: db.$client,
      OAUTH_KV: {
        get: async (key) => ledger.get(key) ?? null,
        put: async (key, value) => ledger.set(key, value),
      },
    };
    const accountIsActive = (id) => isActiveUser(bindings, id);
    const authOrigin = "https://api.example.test";
    const lifecycle = createAvatarLifecycle({ accountIsActive, authOrigin, bucket, db });
    const handle = createAvatarHandler({
      accountIsActive,
      bucket,
      getSession: async () => ({ user: { id: userId } }),
      lifecycle,
      source: "browser",
    });
    process.env.VITE_SERVER_URL = authOrigin;
    globalThis.fetch = (input, init) => handle(new Request(input, init));

    const file = new File(
      [Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)],
      "avatar.png",
      {
        type: "image/png",
      },
    );
    const first = await updateAvatar(undefined, file);
    const attempts = await Promise.allSettled([
      updateAvatar(first, file),
      updateAvatar(first, file),
    ]);
    const latest = attempts.find(({ status }) => status === "fulfilled")?.value;
    assert.ok(latest && latest !== first);
    const conflict = attempts.find(({ status }) => status === "rejected")?.reason;
    assert.ok(conflict instanceof AvatarConflictError);
    assert.equal(conflict.avatarUrl, latest);
    await Promise.all(
      [updateAvatar(first, null), updateAvatar(first, file), updateAvatar(undefined, file)].map(
        (attempt) =>
          assert.rejects(
            attempt,
            (error) => error instanceof AvatarConflictError && error.avatarUrl === latest,
          ),
      ),
    );
    const unguarded = await fetch(`${authOrigin}/api/avatar`, { method: "DELETE" });
    assert.equal(unguarded.status, 428);
    assert.deepEqual(await lifecycle.getCurrent(userId), { image: latest });
    assert.equal(objects.size, 1);
    assert.ok(await lifecycle.isReadable(userId, [...objects].at(0)));

    const shown = await handle(new Request(latest));
    assert.equal(await shown.text(), "image");
    const etag = shown.headers.get("etag");
    const view = (ifNoneMatch) =>
      handle(new Request(latest, { headers: { "if-none-match": ifNoneMatch } }));
    const unchanged = await view(etag);
    assert.equal(unchanged.status, 304);
    assert.equal(await unchanged.text(), "");
    assert.deepEqual(
      ["access-control-allow-origin", "cache-control", "etag"].map((name) =>
        unchanged.headers.get(name),
      ),
      ["*", "public, max-age=0, must-revalidate", etag],
    );
    const views = await Promise.all(
      [`W/${etag}`, `"other", ${etag}`, "*", '"other"', etag.slice(1, -1), "%%%"].map(view),
    );
    assert.deepEqual(
      views.map(({ status }) => status),
      [304, 304, 304, 200, 200, 200],
    );
    await recordAccountDeletion(bindings, userId);
    assert.equal((await view(etag)).status, 404, "a deletion record outranks the account row");
    ledger.clear();

    await updateAvatar(latest, null);
    assert.equal((await view(etag)).status, 404);
    assert.equal(reads, 4, "unchanged and hidden avatars must not be read");
    await assert.rejects(
      updateAvatar(latest, file),
      (error) => error instanceof AvatarConflictError && error.avatarUrl === null,
    );
    assert.equal(objects.size, 0);
    sqlite.exec("DELETE FROM user");
    assert.equal(await accountIsActive(userId), false, "an account without a row is not active");
  } finally {
    sqlite.close();
    globalThis.fetch = originalFetch;
    if (previousOrigin === undefined) delete process.env.VITE_SERVER_URL;
    else process.env.VITE_SERVER_URL = previousOrigin;
  }
});

await test("owner-identity", async () => {
  const sqlite = new Database(":memory:");
  try {
    sqlite.exec(migrations);
    const payload = JSON.stringify(createEmptyCvDocument());
    const documentCipher = await createCvDocumentCipher({
      activeKeyId: "v1",
      keys: { v1: Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url") },
    });
    const encrypted = await documentCipher.encrypt(payload, "alice", 1);
    sqlite.exec(`INSERT INTO user(id,name,email,image,preferred_locale,username) VALUES
        ('alice','Alice','a@example.test','portrait','ko','alice'),
        ('bob','Bob','b@example.test',NULL,'en','bob');`);
    sqlite
      .query("INSERT INTO cv_document(user_id,payload,version) VALUES ('alice',?,1)")
      .run(encrypted);
    sqlite
      .query(`INSERT INTO cv_variant(id,user_id,name,locale,payload,version)
      VALUES ('chosen','alice','Selected','ko',?,1)`)
      .run(encrypted);
    sqlite.exec("UPDATE user SET publication_resume_id='chosen' WHERE id='alice'");
    sqlite
      .query(`INSERT INTO public_cv(user_id,payload,version,document_revision,public_url_enabled,discoverable,share_token)
      VALUES ('alice',?,1,4,1,0,'abcdefghijklmnopqrstuv'),('bob',?,1,2,0,0,NULL)`)
      .run(payload, payload);
    let reads = 0;
    let publicationReads = 0;
    const db = testDatabase(sqlite, (sql) => {
      if (/^select\b/i.test(sql)) reads++;
      if (/^select\b.*\bfrom "public_cv"/i.test(sql)) publicationReads++;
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
    assert.equal(published.data.live.publicSnapshot.payload, payload);
    for (const field of ["document", "shareToken", "preferredLocale", "publicationResumeId"])
      assert.equal(published.data.live[field], null, field);
    const contextValue = { db, userId: "alice", documentCipher };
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
    publicationReads = 0;
    const aliases = await graphql({
      schema,
      source: "{first:viewer{shareToken} second:viewer{publicSnapshot{documentRevision}}}",
      contextValue,
    });
    assert.equal(aliases.errors, undefined);
    assert.equal(publicationReads, 2, "distinct viewer objects must not share a publication");
    async function checkDashboard(resumeId) {
      reads = 0;
      publicationReads = 0;
      const result = await graphql({
        schema,
        source: dashboard.params.text,
        variableValues: { resumeId },
        contextValue,
      });
      assert.equal(result.errors, undefined);
      assert.equal(result.data.viewer.publicSnapshot.payload, payload);
      assert.equal(
        result.data.viewer.shareToken,
        sqlite.query("SELECT share_token FROM public_cv WHERE user_id='alice'").get().share_token,
      );
      assert.equal(publicationReads, 1, "snapshot and token must read one publication");
      assert.equal(reads, 4, "dashboard must read profile, versions, document and publication");
    }
    await checkDashboard(null);
    const navigation = await graphql({
      schema,
      source: dashboard.params.text,
      variableValues: { editing: false },
      contextValue,
    });
    assert.equal(navigation.errors, undefined);
    assert.ok(navigation.data.viewer.document.payload);
    assert.equal("payload" in navigation.data.viewer.publicSnapshot, false);
    assert.equal(typeof navigation.data.viewer.publicSnapshot.publicUrlEnabled, "boolean");
    await ownerData(contextValue).rotateShareToken();
    await checkDashboard("chosen");
    publicationReads = 0;
    const partial = await graphql({
      schema,
      source: `mutation {unpublishCv{${fields} publicSnapshot{documentRevision} shareToken}}`,
      contextValue,
    });
    assert.equal(partial.errors, undefined);
    assert.deepEqual(
      { ...partial.data.unpublishCv },
      { ...viewer, publicSnapshot: null, shareToken: null },
    );
    assert.equal(publicationReads, 1, "unpublishing must read the new, absent publication once");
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

await test("public-listings", async () => {
  const sqlite = new Database(":memory:");
  try {
    sqlite.exec(migrations);
    const usernames = Array.from({ length: 26 }, (_, i) => `person${String(i).padStart(2, "0")}`);
    const payload = JSON.stringify(createEmptyCvDocument());
    for (const [index, name] of usernames.entries()) {
      sqlite
        .query("INSERT INTO user(id,name,email,username) VALUES (?,?,?,?)")
        .run(`id-${name}`, name, `${name}@example.test`, name);
      sqlite
        .query(`INSERT INTO public_cv(user_id,payload,version,discoverable,updated_at)
        VALUES (?,?,1,1,?)`)
        .run(`id-${name}`, payload, index);
    }
    sqlite.exec("UPDATE user SET deletion_requested_at=1 WHERE username='person25'");
    let reads = 0;
    const db = testDatabase(sqlite, () => {
      reads++;
    });
    const records = new Map();
    const batches = [];
    const bindings = {
      OAUTH_KV: {
        async put(key, value) {
          records.set(key, value);
        },
        async get(keys) {
          assert.ok(Array.isArray(keys));
          batches.push(keys.length);
          return new Map(keys.toReversed().map((key) => [key, records.get(key) ?? null]));
        },
      },
    };
    await recordAccountDeletion(bindings, "id-person23");
    const contextValue = { db, bindings, userId: null };
    const recent = await graphql({ schema, source: "{recentCvs{username}}", contextValue });
    assert.equal(recent.errors, undefined);
    assert.deepEqual(
      recent.data.recentCvs.map((entry) => entry.username),
      ["person24", ...usernames.slice(10, 23).toReversed()],
    );
    assert.equal(reads, 1);
    assert.deepEqual(batches, [15]);
    const directory = {
      schema,
      source: "query($cursor:String){discoverableCvs(cursor:$cursor){items{username} nextCursor}}",
      contextValue,
    };
    const first = await graphql(directory);
    assert.equal(first.errors, undefined);
    assert.deepEqual(
      first.data.discoverableCvs.items.map((entry) => entry.username),
      usernames.slice(0, 23),
    );
    assert.equal(first.data.discoverableCvs.nextCursor, "person23");
    assert.equal(reads, 2);
    assert.deepEqual(batches, [15, 24]);
    const last = await graphql({
      ...directory,
      variableValues: { cursor: first.data.discoverableCvs.nextCursor },
    });
    assert.equal(last.errors, undefined);
    assert.deepEqual(
      last.data.discoverableCvs.items.map((entry) => entry.username),
      ["person24"],
    );
    assert.equal(last.data.discoverableCvs.nextCursor, null);
    const empty = await graphql({ ...directory, variableValues: { cursor: "person24" } });
    assert.equal(empty.errors, undefined);
    assert.deepEqual(empty.data.discoverableCvs.items, []);
    assert.deepEqual(batches, [15, 24, 1]);
    const failures = await Promise.all(
      [
        undefined,
        { get: async () => new Map() },
        { get: () => Promise.reject(new Error("KV unavailable")) },
      ].map((OAUTH_KV) => graphql({ ...directory, contextValue: { db, bindings: { OAUTH_KV } } })),
    );
    for (const failed of failures) {
      assert.equal(failed.data, null);
      assert.equal(failed.errors?.length, 1);
    }
  } finally {
    sqlite.close();
  }
});

await test("gallery-lifecycle", async () => {
  const sqlite = new Database(":memory:");
  const originalFetch = globalThis.fetch;
  const previousOrigin = process.env.VITE_SERVER_URL;
  try {
    sqlite.exec(migrations);
    sqlite.exec("INSERT INTO user(id,name,email) VALUES ('alice','Alice','a@example.test')");
    const db = testDatabase(sqlite);
    const key = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
    const bindings = {
      DB: db.$client,
      BETTER_AUTH_SECRET: crypto.randomUUID(),
      BETTER_AUTH_URL: "http://localhost",
      WEB_ORIGINS: "http://localhost",
      CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
      CV_DOCUMENT_KEY_V1: key,
    };
    const writes = [];
    const deleted = [];
    let reads = 0;
    let unavailable = false;
    const bucket = {
      put: async (objectKey) => {
        writes.push(objectKey);
        return {};
      },
      get: async () => {
        reads++;
        return { body: "image", writeHttpMetadata() {} };
      },
      delete: async (objectKey) => {
        if (unavailable) throw new Error("Storage unavailable");
        deleted.push(objectKey);
      },
    };
    let time = Date.now();
    const lifecycle = createCvImageLifecycle({
      db,
      bucket,
      now: () => new Date(time),
      isImageReferenced: (owner, id) => isRuntimeCvImageReferenced(bindings, owner, id),
    });
    const handle = createCvImageHandler({
      bucket,
      lifecycle,
      isActiveUser: async () => true,
      getImage: (owner, id) => getReadableCvImage(db, owner, id),
      getSession: async () => ({ user: { id: "alice" } }),
    });
    process.env.VITE_SERVER_URL = bindings.BETTER_AUTH_URL;
    globalThis.fetch = async (input, init) => {
      await handle(new Request(input, init));
      throw new Error("Response lost");
    };
    const file = new File(["RIFF0000WEBP"], "gallery.webp", { type: "image/webp" });
    const orphan = crypto.randomUUID();
    await assert.rejects(uploadCvImage(orphan, file), /Response lost/);
    globalThis.fetch = (input, init) => handle(new Request(input, init));
    time += 23 * 60 * 60 * 1000;
    await uploadCvImage(orphan, file);
    await assert.rejects(
      uploadCvImage(orphan, new File([file, "changed"], file.name, { type: file.type })),
      { status: 409 },
    );
    assert.equal(writes.length, 1);
    const url = "http://localhost/api/cv-images";
    const permanent = await (await fetch(url, { method: "POST", body: file })).json();
    await assert.rejects(uploadCvImage(permanent.id, file), { status: 409 });
    const [current, published, history, copy] = Array.from({ length: 4 }, () =>
      crypto.randomUUID(),
    );
    const cipher = await createCvDocumentCipher({ activeKeyId: "v1", keys: { v1: key } });
    await Promise.all(
      [
        [current, "INSERT INTO cv_document(user_id,payload,version) VALUES ('alice',?,1)"],
        [published, "INSERT INTO public_cv(user_id,payload,version) VALUES ('alice',?,1)"],
        [
          history,
          "INSERT INTO cv_document_revision(user_id,payload,version,revision,source) VALUES ('alice',?,1,1,'web')",
        ],
        [
          copy,
          "INSERT INTO cv_variant(id,user_id,name,locale,payload,version) VALUES ('copy','alice','Copy','en',?,1)",
        ],
      ].map(async ([id, statement]) => {
        await uploadCvImage(id, file);
        const payload = JSON.stringify({
          ...createEmptyCvDocument(),
          projects: [
            {
              id: "project",
              title: "Example",
              showInCv: true,
              images: [{ id, width: 1, height: 1 }],
            },
          ],
        });
        sqlite
          .query(statement)
          .run(id === published ? payload : await cipher.encrypt(payload, "alice", 1));
      }),
    );
    time += 60 * 60 * 1000;
    await lifecycle.resume();
    assert.deepEqual(deleted, []);
    time += 23 * 60 * 60 * 1000;
    bindings.CV_DOCUMENT_KEY_V1 = undefined;
    await assert.rejects(lifecycle.resume(), /cleanup is incomplete/);
    assert.deepEqual(deleted, []);
    bindings.CV_DOCUMENT_KEY_V1 = key;
    await lifecycle.resume();
    assert.deepEqual(deleted, [writes[0]]);
    assert.equal(await getCvImage(db, "alice", orphan), null);
    const pending = await handle(new Request(`${url}/${copy}`, { method: "DELETE" }));
    assert.equal(pending.status, 202);
    assert.deepEqual(await pending.json(), { removed: false, pending: true });
    await assert.rejects(uploadCvImage(copy, file), { status: 409 });
    time += 24 * 60 * 60 * 1000;
    await lifecycle.resume();
    assert.deepEqual(deleted, [writes[0]]);
    const copyImage = await getCvImage(db, "alice", copy);
    const copyTag = (await handle(new Request(`${url}/${copy}`))).headers.get("etag");
    const viewCopy = () =>
      handle(new Request(`${url}/${copy}`, { headers: { "if-none-match": copyTag } }));
    const unchanged = await viewCopy();
    assert.equal(unchanged.status, 304);
    assert.equal(unchanged.headers.get("cache-control"), "private, no-cache");
    sqlite.exec("DELETE FROM cv_variant");
    time += 23 * 60 * 60 * 1000;
    await lifecycle.resume();
    assert.deepEqual(deleted, [writes[0]]);
    time += 60 * 60 * 1000;
    bindings.CV_DOCUMENT_KEY_V1 = undefined;
    await assert.rejects(lifecycle.resume(), /cleanup is incomplete/);
    bindings.CV_DOCUMENT_KEY_V1 = key;
    unavailable = true;
    await assert.rejects(lifecycle.resume(), /cleanup is incomplete/);
    assert.equal((await viewCopy()).status, 404);
    unavailable = false;
    await lifecycle.resume();
    assert.deepEqual(deleted, [writes[0], copyImage.objectKey]);
    assert.equal(await getCvImage(db, "alice", copy), null);
    const busy = await lifecycle.reserveUpload("alice", crypto.randomUUID());
    assert.equal(await lifecycle.remove("alice", busy.imageId), 409);
    assert.ok(await lifecycle.completeUpload(busy));
    time += 30 * 24 * 60 * 60 * 1000;
    await lifecycle.resume();
    await Promise.all(
      [busy.imageId, permanent.id, current, published, history].map(async (id) => {
        assert.equal((await getCvImage(db, "alice", id)).state, "ready");
      }),
    );

    sqlite.exec("UPDATE user SET username='alice'");
    const ledger = new Map();
    bindings.AVATARS = bucket;
    bindings.OAUTH_KV = {
      get: async (name) => ledger.get(name) ?? null,
      put: async (name, value) => ledger.set(name, value),
    };
    const handlePublic = createRuntimeCvImageHandler(bindings);
    const publicUrl = `http://localhost/cv-images/alice/${published}`;
    const publicTag = (await handlePublic(new Request(publicUrl))).headers.get("etag");
    const viewPublic = () =>
      handlePublic(new Request(publicUrl, { headers: { "if-none-match": publicTag } }));
    async function checkHidden(hide, restore) {
      assert.equal((await viewPublic()).status, 304);
      await hide();
      assert.equal((await viewPublic()).status, 404);
      await restore?.();
    }
    const { payload } = sqlite.query("SELECT payload FROM public_cv").get();
    const publishPayload = sqlite.query("UPDATE public_cv SET payload=?");
    await checkHidden(
      () => publishPayload.run(JSON.stringify(createEmptyCvDocument())),
      () => publishPayload.run(payload),
    );
    await checkHidden(
      () => sqlite.exec("UPDATE public_cv SET public_url_enabled=0"),
      () => sqlite.exec("UPDATE public_cv SET public_url_enabled=1"),
    );
    await checkHidden(
      () => sqlite.exec("UPDATE user SET deletion_requested_at=1"),
      () => sqlite.exec("UPDATE user SET deletion_requested_at=NULL"),
    );
    await checkHidden(
      () => recordAccountDeletion(bindings, "alice"),
      () => ledger.clear(),
    );
    await checkHidden(() => ownerData({ db, userId: "alice" }).unpublish());
    assert.equal(reads, 2, "unchanged and hidden images must not be read");

    assert.equal(await lifecycle.remove("alice", busy.imageId), 204);
    assert.equal(deleted.at(-1), busy.objectKey);
    bindings.CV_DOCUMENT_KEY_V1 = undefined;
    await Promise.all(
      Array.from({ length: 30 }, async () => {
        const image = await lifecycle.reserveUpload("alice", crypto.randomUUID());
        await lifecycle.completeUpload(image);
        assert.equal(await lifecycle.remove("alice", image.imageId), 202);
      }),
    );
    time += 15 * 60 * 1000;
    const interrupted = await lifecycle.reserveUpload("alice", crypto.randomUUID());
    time += 15 * 60 * 1000;
    await assert.rejects(lifecycle.resume(), /cleanup is incomplete/);
    await assert.rejects(lifecycle.resume(), /cleanup is incomplete/);
    assert.equal(deleted.at(-1), interrupted.objectKey);
  } finally {
    sqlite.close();
    globalThis.fetch = originalFetch;
    if (previousOrigin === undefined) delete process.env.VITE_SERVER_URL;
    else process.env.VITE_SERVER_URL = previousOrigin;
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
    const db = testDatabase(sqlite);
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
      updatedAt: new Date(),
    };
    assert.equal(
      await alice.publish({ ...snapshot, documentRevision: 1 }, document, true, null, "selected"),
      false,
    );
    assert.equal(await alice.publish(snapshot, document, false, null, "selected"), true);
    assert.equal(await alice.setPublicationResume(null, "selected", null), false);
    assert.equal((await alice.profile()).publicationResumeId, "selected");
    const contextValue = { db, userId: "alice", documentCipher: cipher };
    const create = (variableValues) =>
      graphql({ schema, source: createResume.params.text, contextValue, variableValues });
    const blank = { id: crypto.randomUUID(), name: "Draft", locale: "ko" };
    const copy = { ...blank, id: crypto.randomUUID(), copyFromId: blank.id, expectedRevision: 2 };
    for (const result of await Promise.all([create(blank), create(blank)]))
      assert.equal(result.errors, undefined);
    assert.equal(await alice.saveDocument(encrypted, document, 1, "web", blank.id), true);
    assert.equal((await create(copy)).errors, undefined);
    assert.equal(await alice.saveDocument(encrypted, document, 2, "web", blank.id), true);
    assert.equal((await create(copy)).errors, undefined);
    await Promise.all(
      [
        { ...blank, expectedRevision: 0 },
        { ...blank, expectedRevision: 2, copyFromId: "selected" },
        { ...copy, copyFromId: "selected" },
        { ...copy, expectedRevision: 3 },
        { ...copy, name: "Renamed" },
        { ...copy, locale: "en" },
      ].map(async (changed) => {
        assert.equal((await create(changed)).errors?.[0].extensions.code, "CONFLICT");
      }),
    );
    const concurrent = { ...blank, id: crypto.randomUUID() };
    const results = await Promise.all([
      create(concurrent),
      create({ ...concurrent, expectedRevision: 0 }),
    ]);
    assert.equal(results.filter((result) => !result.errors).length, 1);
    assert.equal(results.find((result) => result.errors)?.errors[0].extensions.code, "CONFLICT");
    assert.equal(await alice.variantCount(), 4);
    const publishRevision = (expectedRevision, expectedPublication, publicUrlEnabled) =>
      graphql({
        schema,
        source: publish.params.text,
        contextValue,
        variableValues: {
          input: { resumeId: "selected", expectedRevision, expectedPublication, publicUrlEnabled },
        },
      });
    async function checkPublicationChange(change) {
      const { shareToken, publicUrlEnabled, documentRevision } = await alice.publication();
      const previous = { shareToken, publicUrlEnabled };
      if (change === "rotate") await alice.rotateShareToken();
      else {
        const changed = await publishRevision(documentRevision, previous, change === "public");
        assert.equal(changed.errors, undefined);
      }
      const current = await alice.publication();
      assert.equal(current.documentRevision, documentRevision);
      assert.equal(current.publicUrlEnabled, change === "public");
      assert.equal(current.shareToken === shareToken, change !== "rotate");
      const draft = { ...document, profile: { displayName: change } };
      const saved = await graphql({
        schema,
        source: save.params.text,
        contextValue,
        variableValues: {
          resumeId: "selected",
          input: { expectedRevision: documentRevision, payload: JSON.stringify(draft), version: 1 },
        },
      });
      assert.equal(saved.errors, undefined);
      const { revision } = saved.data.saveDocument.document;
      assert.equal(revision, documentRevision + 1);
      const stale = await publishRevision(revision, previous, publicUrlEnabled);
      assert.equal(stale.errors?.[0].extensions.code, "CONFLICT", change);
      assert.deepEqual(await alice.publication(), current);
      const retained = await alice.variant("selected");
      assert.equal(retained.revision, revision);
      assert.deepEqual(JSON.parse(await cipher.decrypt(retained.payload, "alice", 1)), draft);
      const reviewed = await publishRevision(
        revision,
        { shareToken: current.shareToken, publicUrlEnabled: current.publicUrlEnabled },
        current.publicUrlEnabled,
      );
      assert.equal(reviewed.errors, undefined);
      const { publicSnapshot } = reviewed.data.publishCv;
      assert.equal(publicSnapshot.documentRevision, revision);
      assert.equal(publicSnapshot.publicUrlEnabled, current.publicUrlEnabled);
      assert.equal(reviewed.data.publishCv.shareToken, current.shareToken);
      assert.equal(JSON.parse(publicSnapshot.payload).profile.displayName, change);
    }
    await checkPublicationChange("public");
    await checkPublicationChange("unlisted");
    await checkPublicationChange("rotate");

    const previous = await alice.publication();
    const expectedPublication = {
      shareToken: previous.shareToken,
      publicUrlEnabled: previous.publicUrlEnabled,
    };
    const switchSource = (input) =>
      graphql({
        schema,
        source: selectSource.params.text,
        contextValue,
        variableValues: {
          input: {
            expectedResumeId: "selected",
            resumeId: blank.id,
            expectedPublication,
            ...input,
          },
        },
      });
    for (const result of await Promise.all([
      switchSource({ expectedResumeId: null }),
      switchSource({ expectedRevision: 2 }),
      switchSource({ resumeId: "missing" }),
      switchSource({ expectedPublication: { ...expectedPublication, publicUrlEnabled: true } }),
      switchSource({ expectedPublication: { ...expectedPublication, shareToken: "stale" } }),
    ]))
      assert.equal(result.errors?.[0].extensions.code, "CONFLICT");
    assert.deepEqual(await alice.publication(), previous);
    assert.equal((await alice.profile()).publicationResumeId, "selected");

    const next = await switchSource({});
    assert.equal(next.errors, undefined);
    const switched = next.data.setPublicationResume;
    assert.equal(switched.publicationResumeId, blank.id);
    assert.equal(switched.shareToken, previous.shareToken);
    assert.equal(switched.publicSnapshot.publicUrlEnabled, previous.publicUrlEnabled);
    assert.equal(switched.publicSnapshot.documentRevision, 3);
    assert.equal(JSON.parse(switched.publicSnapshot.payload).profile, null);
    const toDefault = await switchSource({ expectedResumeId: blank.id, resumeId: null });
    assert.equal(toDefault.errors, undefined);
    assert.equal(toDefault.data.setPublicationResume.publicationResumeId, null);
    assert.equal(toDefault.data.setPublicationResume.publicSnapshot.documentRevision, 0);
    assert.equal(toDefault.data.setPublicationResume.shareToken, previous.shareToken);
  } finally {
    sqlite.close();
  }
});

await test("view-stats", async () => {
  const sqlite = new Database(":memory:");
  try {
    sqlite.exec(migrations);
    sqlite.exec(`INSERT INTO user(id,name,email) VALUES ('alice','Alice','a@example.test'),('bob','Bob','b@example.test');
      INSERT INTO cv_view_daily VALUES ('alice','2025-01-01',201,8),('alice','2025-01-02',7,3),('alice','2025-01-03',12,4);
      INSERT INTO cv_view_hourly VALUES ('alice',strftime('%Y-%m-%dT%H','now','-1 hour'),5,1);
      INSERT INTO cv_view_visitor_hour VALUES ('alice',strftime('%Y-%m-%dT%H','now','-1 hour'),'visitor');
      WITH RECURSIVE sources(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM sources WHERE n < 100)
      INSERT INTO cv_view_breakdown
        SELECT 'alice','2025-01-01','source','site' || n || '.test',2 FROM sources;
      INSERT INTO cv_view_breakdown VALUES
        ('alice','2025-01-01','source','tail.test',1),
        ('alice','2025-01-02','source','other',7),
        ('alice','2025-01-01','device','desktop',200),
        ('alice','2025-01-02','device','desktop',7),
        ('alice','2025-01-01','device','mobile',1),
        ('alice','2025-01-01','browser','Chrome',200),
        ('alice','2025-01-02','browser','Chrome',7),
        ('alice','2025-01-01','browser','Safari',1),
        ('alice','2025-01-01T12','browser','Chrome',200),
        ('alice','2025-01-03','source','other',12),
        ('bob','2025-01-02','source','other',5);`);
    const reads = [];
    const contextValue = {
      db: testDatabase(sqlite, (sql) => reads.push(sql)),
      userId: "alice",
    };
    const summary = await graphql({
      schema,
      source: `{ viewer {
        daily: viewStats(from:"2025-01-01",to:"2025-01-02") {
          from to totalViews windowUniques days { day views uniques } hours { hour views uniques }
        }
        hourly: viewStats(hours:24) {
          asOf from to totalViews windowUniques days { day views uniques } hours { hour views uniques }
        }
      } }`,
      contextValue,
    });
    assert.equal(summary.errors, undefined);
    const { daily, hourly } = summary.data.viewer;
    assert.equal(daily.from, "2025-01-01");
    assert.equal(daily.to, "2025-01-02");
    assert.equal(daily.totalViews, 220);
    assert.equal(daily.windowUniques, 11);
    assert.deepEqual(
      daily.days.map(({ views }) => views),
      [7, 201],
    );
    assert.deepEqual(daily.hours, []);
    assert.equal(hourly.to, hourly.asOf.slice(0, 13));
    assert.equal(
      hourly.from,
      new Date(Date.parse(hourly.asOf) - 23 * 3_600_000).toISOString().slice(0, 13),
    );
    assert.deepEqual(hourly.days, []);
    assert.equal(hourly.hours[0].views, 5);
    assert.equal(hourly.windowUniques, 1);
    assert.equal(reads.filter((sql) => sql.includes("cv_view_breakdown")).length, 0);
    reads.length = 0;
    const result = await graphql({
      schema,
      source: insights.params.text,
      variableValues: { from: daily.from, to: daily.to },
      contextValue,
    });
    assert.equal(result.errors, undefined);
    assert.equal(reads.filter((sql) => sql.includes("cv_view_breakdown")).length, 1);
    assert.equal(reads.filter((sql) => sql.includes("cv_view_daily")).length, 2);
    const { breakdown } = result.data.viewer.viewStats;
    for (const dimension of ["source", "device", "browser"]) {
      const rows = breakdown.filter((row) => row.dimension === dimension);
      assert.equal(
        rows.reduce((total, row) => total + row.views, 0),
        208,
        dimension,
      );
    }
    const sources = breakdown.filter((row) => row.dimension === "source");
    assert.equal(sources.length, 101);
    assert.equal(sources.find((row) => row.value === "other").views, 8);
    assert.equal(breakdown.find((row) => row.value === "mobile").views, 1);
    assert.equal(breakdown.find((row) => row.value === "Safari").views, 1);
  } finally {
    sqlite.close();
  }
});

await test("directory results use reviewed assets and public institution facts only", async () => {
  const sqlite = new Database(":memory:");
  try {
    sqlite.exec(migrations);
    for (const { company_id, asset_url, checksum } of sqlite
      .query("SELECT company_id, asset_url, checksum FROM company_logo")
      .all()) {
      assert.equal(
        asset_url,
        "https://api.working.cv/company-logos/" + company_id + ".svg?v=" + checksum.slice(0, 12),
      );
    }
    assert.deepEqual(
      sqlite
        .query(
          "SELECT id FROM school WHERE source_reference <> website_url OR source_reference NOT LIKE 'https://%'",
        )
        .all(),
      [],
    );
    const fields = ["englishName", "id", "localName", "name", "websiteUrl"];
    assert.deepEqual(
      Object.keys(schema.getType("SchoolSearchResult").getFields()).toSorted(),
      fields,
    );
    assert.deepEqual(
      Object.keys(schema.getType("CompanySearchResult").getFields()).toSorted(),
      [...fields, "logoUrl"].toSorted(),
    );

    const query = {
      schema,
      source: '{ companies(search: "figma") { id logoUrl } }',
      contextValue: { db: testDatabase(sqlite) },
    };
    sqlite.exec(
      "UPDATE company_logo SET reviewed_at=1, next_review_at=unixepoch()+86400 WHERE company_id='figma'",
    );
    const current = await graphql(query);
    assert.ifError(current.errors);
    assert.match(current.data.companies.find(({ id }) => id === "figma").logoUrl, /\/figma\.svg\?/);
    sqlite.exec("UPDATE company_logo SET next_review_at=2 WHERE company_id='figma'");
    const expired = await graphql(query);
    assert.ifError(expired.errors);
    assert.equal(expired.data.companies.find(({ id }) => id === "figma").logoUrl, null);
  } finally {
    sqlite.close();
  }
});

await test("private referral buckets and mobile browser precedence", () => {
  const origin = "https://www.example.com";
  for (const value of [
    undefined,
    "broken",
    "/cv",
    "//example.com",
    "https://",
    "mailto:user@example.com",
    "ftp://example.com",
    "data:,cv",
    origin + "/" + "x".repeat(300),
  ]) {
    assert.equal(sourceDomain(value, origin), "direct");
  }
  assert.equal(sourceDomain("https://WWW.example.com:443/path?q=private", origin), "internal");
  for (const value of ["http://www.example.com", origin + ":8443", "https://jobs.example.com"]) {
    assert.equal(sourceDomain(value, origin), "example.com");
  }
  assert.equal(sourceDomain(origin, null), "example.com");
  assert.equal(sourceDomain("https://private.github.io/team", origin), "github.io");
  assert.equal(sourceDomain("https://localhost:8080", origin), "other");
  assert.equal(sourceDomain("https://127.0.0.1", origin), "other");

  const safari =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1";
  assert.deepEqual(
    viewDimensions(safari, "https://person.example.co.uk/cv?token=private", origin),
    {
      source: "example.co.uk",
      browser: "Safari",
      device: "mobile",
    },
  );
  assert.equal(viewDimensions(safari + " EdgiOS/120", null, origin).browser, "Edge");
  assert.equal(viewDimensions("iPad Mobile/15E148", null, origin).device, "tablet");
  assert.equal(viewDimensions("Android 12 Chrome/110", null, origin).device, "tablet");
  assert.deepEqual(viewDimensions("Opera/9.80 (Android; Opera Mini/36.2)", null, origin), {
    source: "direct",
    browser: "Opera",
    device: "mobile",
  });
  assert.deepEqual(viewDimensions("x".repeat(1024) + safari, null, origin), {
    source: "direct",
    browser: "other",
    device: "other",
  });
});

await test("view-beacon", async () => {
  const shareToken = "MixedCaseToken_1234567";
  let activeToken = shareToken;
  const recorded = [];
  let session = null;
  const handle = createCvViewHandler({
    getSession: async () => session,
    isAllowedOrigin: (origin) => origin === "https://web.example.test",
    now: () => new Date(),
    recordView: async ({ userId }) => recorded.push(userId),
    resolveOwnerId: async (target) => {
      if (target.shareToken === activeToken) return "owner-without-username";
      if (target.username === "alice") return "public-owner";
      return null;
    },
    visitorHash: async () => "visitor",
  });
  const visit = async (target, headers) =>
    (
      await handle(
        new Request("https://api.example.test/api/cv-views", {
          method: "POST",
          headers: {
            origin: "https://web.example.test",
            "user-agent":
              "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
            ...headers,
          },
          body: JSON.stringify(target),
        }),
      )
    ).status;
  assert.equal(await visit({ username: "Alice" }), 204);
  assert.equal(await visit({ shareToken }), 204);
  assert.equal(await visit({ shareToken: shareToken.toLowerCase() }), 204);
  assert.equal(await visit({ shareToken: "malformed" }), 400);
  assert.equal(await visit({ username: "alice", shareToken }), 400);
  assert.equal(await visit({ shareToken }, { dnt: "1" }), 204);
  assert.equal(await visit({ username: "Alice" }, { "sec-gpc": "1" }), 204);
  assert.equal(await visit({ username: "Alice" }, { purpose: "prefetch" }), 204);
  session = { user: { id: "owner-without-username" } };
  assert.equal(await visit({ shareToken }), 204);
  session = null;
  activeToken = null;
  assert.equal(await visit({ shareToken }), 204);
  assert.deepEqual(recorded, ["public-owner", "owner-without-username"]);
});
