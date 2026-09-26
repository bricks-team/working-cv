import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { createCvDocumentCipher } from "../../src/cv-document-crypto";
import type { ServerBindings } from "../../src/env";
import { createDataVerificationWorker } from "./data-verification-worker";
import { verifyAllDataPages, type DataVerificationRequest } from "./data-verification-protocol";
import { createMigrationDatabase } from "./d1-schema-inventory.mjs";

const token = "synthetic-verification-token";
const key = Buffer.alloc(32, 11).toString("base64url");
const expiresAt = 100;
const authorizationDigest = createHash("sha256").update(token).digest("hex");
const generation = "22222222-2222-4222-8222-222222222222";
const imageId = (index = 1) => `11111111-1111-4111-8111-${String(index).padStart(12, "0")}`;
const worker = () => createDataVerificationWorker({ authorizationDigest, expiresAt, now: () => 1 });

function request(
  body: unknown = { target: "cv_document", cursor: "" },
  authorization = `Bearer ${token}`,
) {
  return new Request("https://example.test/__verify-data", {
    method: "POST",
    headers: { authorization },
    body: JSON.stringify(body),
  });
}

function fixture() {
  const sqlite = createMigrationDatabase();
  let queries = 0;
  const pageQueries: number[] = [];
  function checkBudget() {
    queries += 1;
    if (queries > 1000) throw new Error("D1 invocation query limit exceeded");
  }
  function prepare(sql: string, values: (string | number)[] = []): D1PreparedStatement {
    return {
      bind: (...parameters: (string | number)[]) => prepare(sql, parameters),
      all: async () => {
        checkBudget();
        return { success: true, results: sqlite.prepare(sql).all(...values) };
      },
      first: async () => {
        checkBudget();
        return sqlite.prepare(sql).get(...values) ?? null;
      },
    } as D1PreparedStatement;
  }
  const objects = new Map<string, Uint8Array>();
  const bindings: ServerBindings = {
    DB: Object.assign(Object.create(null), { prepare }),
    AVATARS: Object.assign(Object.create(null), {
      list: async ({
        prefix,
        limit,
        cursor,
      }: {
        prefix: string;
        limit: number;
        cursor?: string;
      }) => {
        const keys = [...objects.keys()].filter((key) => key.startsWith(prefix)).sort();
        const start = Number(cursor ?? 0);
        const page = keys.slice(start, start + limit);
        return {
          objects: page.map((key) => ({ key })),
          truncated: start + limit < keys.length,
          cursor: String(start + limit),
        };
      },
      head: async (key: string) => (objects.has(key) ? { key } : null),
    }),
    BETTER_AUTH_URL: "https://api.example.test",
    CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
    CV_DOCUMENT_KEY_V1: key,
  };
  sqlite.exec("INSERT INTO user(id,name,email) VALUES ('owner','Owner','owner@example.test')");
  const handler = worker();
  async function page(value: DataVerificationRequest) {
    queries = 0;
    const result = await handler.fetch(request(value), bindings);
    pageQueries.push(queries);
    return result;
  }
  function addImage(index = 1, userId = "owner") {
    const id = imageId(index);
    const objectKey = `cv-images/${userId}/${id}.${generation}.webp`;
    objects.set(objectKey, new Uint8Array());
    sqlite
      .prepare(
        "INSERT INTO cv_image(user_id,image_id,object_key,state,operation_id) VALUES (?,?,?,'ready','operation')",
      )
      .run(userId, id, objectKey);
    return objectKey;
  }
  function addAvatar(index = 1, userId = "owner") {
    const objectKey = `avatars/${userId}/${imageId(index)}`;
    const avatarUrl = `https://api.example.test/avatars/${encodeURIComponent(userId)}?v=${imageId(index)}`;
    sqlite.prepare("UPDATE user SET image = ? WHERE id = ?").run(avatarUrl, userId);
    sqlite
      .prepare(
        "INSERT INTO avatar_object(user_id,object_key,avatar_url,state) VALUES (?,?,?,'ready')",
      )
      .run(userId, objectKey, avatarUrl);
    objects.set(objectKey, new Uint8Array());
    return { objectKey, avatarUrl };
  }
  return {
    sqlite,
    bindings,
    objects,
    page,
    addImage,
    addAvatar,
    pageQueries,
    verify: () => verifyAllDataPages(page, () => {}),
  };
}

test("verification never queries data for invalid authorization, requests, or expired sessions", async () => {
  let accesses = 0;
  const bindings = new Proxy({} as ServerBindings, {
    get() {
      accesses += 1;
      throw new Error("Unexpected data access");
    },
  });
  assert.equal((await worker().fetch(request(undefined, "Bearer wrong"), bindings)).status, 404);
  const expired = createDataVerificationWorker({ authorizationDigest, expiresAt, now: () => 100 });
  assert.equal((await expired.fetch(request(), bindings)).status, 410);
  const bodies = [
    null,
    { target: "user", cursor: "" },
    { target: "cv_document", cursor: "x".repeat(2049) },
    { target: "cv_document", cursor: "", sql: "private" },
    { target: "cv_document", cursor: "x".repeat(9000) },
  ];
  const responses = await Promise.all(
    bodies.map((body) => worker().fetch(request(body), bindings)),
  );
  for (const response of responses) assert.equal(response.status, 409);
  assert.equal(accesses, 0);
});

test("verification checks every stored table and rejects encrypted content without exposing it", async () => {
  const { sqlite, bindings, page, verify } = fixture();
  const cipher = await createCvDocumentCipher({ activeKeyId: "v1", keys: { v1: key } });
  const payload = JSON.stringify(createEmptyCvDocument());
  const encrypted = await cipher.encrypt(payload, "owner", 1);
  try {
    sqlite
      .prepare("INSERT INTO cv_document(user_id,payload,version,revision) VALUES ('owner',?,1,1)")
      .run(encrypted);
    sqlite
      .prepare(
        "INSERT INTO cv_document_revision(user_id,revision,payload,version,source) VALUES ('owner',1,?,1,'web')",
      )
      .run(encrypted);
    sqlite
      .prepare(
        "INSERT INTO cv_variant(id,user_id,name,locale,payload,version) VALUES ('version','owner','Application','en',?,1)",
      )
      .run(encrypted);
    sqlite
      .prepare("INSERT INTO public_cv(user_id,payload,version) VALUES ('owner',?,1)")
      .run(payload);
    assert.deepEqual((await verify()).counts, {
      cv_document: 1,
      cv_document_revision: 1,
      cv_variant: 1,
      public_cv: 1,
    });
    const unsupported = await cipher.encrypt(
      JSON.stringify({
        ...createEmptyCvDocument(),
        profile: { displayName: "private-content", skills: ["private-skill"] },
      }),
      "owner",
      1,
    );
    sqlite.prepare("UPDATE cv_variant SET payload = ?").run(unsupported);
    const rejected = await page({ target: "cv_variant", cursor: "" });
    assert.equal(rejected.status, 409);
    assert.doesNotMatch(await rejected.text(), /owner|private-content|private-skill|ciphertext/);
    sqlite.prepare("UPDATE cv_variant SET payload = ?").run(encrypted);
    bindings.CV_DOCUMENT_KEY_V1 = Buffer.alloc(32, 12).toString("base64url");
    assert.equal((await page({ target: "cv_variant", cursor: "" })).status, 409);
  } finally {
    sqlite.close();
  }
});

test("verification rejects unsupported format versions and oversized plaintext", async () => {
  const { sqlite, page } = fixture();
  const cipher = await createCvDocumentCipher({ activeKeyId: "v1", keys: { v1: key } });
  const payload = JSON.stringify(createEmptyCvDocument());
  try {
    sqlite.exec("PRAGMA ignore_check_constraints = ON");
    sqlite
      .prepare("INSERT INTO cv_document(user_id,payload,version) VALUES ('owner',?,2)")
      .run(await cipher.encrypt(payload, "owner", 2));
    assert.equal((await page({ target: "cv_document", cursor: "" })).status, 409);
    sqlite
      .prepare("INSERT INTO public_cv(user_id,payload,version) VALUES ('owner',?,2)")
      .run(payload);
    assert.equal((await page({ target: "public_cv", cursor: "" })).status, 409);
    sqlite
      .prepare("UPDATE public_cv SET payload = ?, version = 1")
      .run(payload + " ".repeat(1_000_000));
    assert.equal((await page({ target: "public_cv", cursor: "" })).status, 409);
  } finally {
    sqlite.close();
  }
});

test("verification rejects unregistered, missing, unfinished, and cross-owner physical images", async () => {
  const { sqlite, objects, page, addImage, verify } = fixture();
  try {
    const objectKey = addImage();
    assert.equal((await verify()).images, 1);
    objects.clear();
    assert.equal((await page({ target: "image_registry", cursor: "" })).status, 409);
    objects.set(objectKey, new Uint8Array());
    sqlite.exec("UPDATE cv_image SET state = 'deleting'");
    assert.equal((await page({ target: "image_objects", cursor: "" })).status, 409);
    sqlite.exec("UPDATE cv_image SET state = 'ready'");
    const wrongOwnerKey = objectKey.replace("/owner/", "/other/");
    sqlite.exec("INSERT INTO user(id,name,email) VALUES ('other','Other','other@example.test')");
    sqlite.prepare("UPDATE cv_image SET object_key = ?").run(wrongOwnerKey);
    objects.delete(objectKey);
    objects.set(wrongOwnerKey, new Uint8Array());
    assert.equal((await page({ target: "image_registry", cursor: "" })).status, 409);
    assert.equal((await page({ target: "image_objects", cursor: "" })).status, 409);
    sqlite.exec("DELETE FROM cv_image");
    assert.equal((await page({ target: "image_objects", cursor: "" })).status, 409);
  } finally {
    sqlite.close();
  }
});

test("verification paginates retained images within each invocation query budget", async () => {
  const { sqlite, pageQueries, addImage, verify } = fixture();
  const cipher = await createCvDocumentCipher({ activeKeyId: "v1", keys: { v1: key } });
  const document = createEmptyCvDocument();
  try {
    for (let index = 1; index <= 60; index += 1) {
      addImage(index);
      document.projects.push({
        id: `project-${index}`,
        title: "Project",
        showInCv: true,
        images: [{ id: imageId(index), width: 1, height: 1 }],
      });
    }
    document.projectOrder = document.projects.map(({ id }) => id);
    const encrypted = await cipher.encrypt(JSON.stringify(document), "owner", 1);
    const insert = sqlite.prepare(
      "INSERT INTO cv_document_revision(user_id,revision,payload,version,source) VALUES ('owner',?,?,1,'web')",
    );
    for (let revision = 1; revision <= 17; revision += 1) insert.run(revision, encrypted);
    assert.deepEqual(await verify(), {
      status: "verified",
      counts: { cv_document: 0, cv_document_revision: 17, cv_variant: 0, public_cv: 0 },
      images: 60,
      avatars: 0,
    });
    assert.equal(Math.max(...pageQueries), 61);
    sqlite.prepare("DELETE FROM cv_image WHERE image_id = ?").run(imageId(60));
    await assert.rejects(verify(), /verification page failed/);
  } finally {
    sqlite.close();
  }
});

test("verification visits every registry and storage page and fails late missing references", async () => {
  const { sqlite, objects, addImage, verify } = fixture();
  try {
    sqlite.exec("INSERT INTO user(id,name,email) VALUES ('other','Other','other@example.test')");
    let last = "";
    for (let index = 1; index <= 101; index += 1)
      last = addImage(index, index <= 60 ? "owner" : "other");
    assert.equal((await verify()).images, 101);
    objects.delete(last);
    await assert.rejects(verify(), /verification page failed/);
  } finally {
    sqlite.close();
  }
});

test("page collection rejects incomplete, mismatched, expired, and inventory-changing results", async () => {
  const good = ({ target, cursor }: DataVerificationRequest) =>
    Response.json({ status: "verified", target, cursor, count: 0, done: true });
  await assert.rejects(
    verifyAllDataPages(
      async (page) => Response.json({ status: "verified", ...page, count: 5, done: false }),
      () => {},
    ),
    /Invalid data verification page/,
  );
  await assert.rejects(
    verifyAllDataPages(
      async (page) =>
        Response.json({ status: "verified", ...page, target: "user", count: 0, done: true }),
      () => {},
    ),
  );
  await assert.rejects(
    verifyAllDataPages(
      async (page) =>
        page.target === "public_cv" ? new Response(null, { status: 410 }) : good(page),
      () => {},
    ),
    /verification page failed/,
  );
  await assert.rejects(
    verifyAllDataPages(
      async (page) =>
        page.target === "image_registry"
          ? Response.json({ status: "verified", ...page, count: 1, done: true })
          : good(page),
      () => {},
    ),
    /Image inventory changed/,
  );
  let checks = 0;
  await assert.rejects(
    verifyAllDataPages(
      async (page) => good(page),
      () => {
        checks += 1;
        if (checks > 2) throw new Error("expired");
      },
    ),
    /expired/,
  );
});

test("avatar verification requires the exact current generation and rejects pending or leftover objects", async () => {
  const { sqlite, objects, addAvatar, page, verify } = fixture();
  try {
    const { objectKey } = addAvatar();
    sqlite
      .prepare(
        "INSERT INTO user(id,name,email,image) VALUES ('external','External','external@example.test',?)",
      )
      .run(`https://external.example.test/avatars/external?v=${generation}`);
    assert.equal((await verify()).avatars, 1);
    objects.set("avatars/owner", new Uint8Array());
    assert.equal((await page({ target: "avatar_objects", cursor: "" })).status, 409);
    objects.delete("avatars/owner");
    objects.delete(objectKey);
    assert.equal((await page({ target: "avatar_references", cursor: "" })).status, 409);
    objects.set(objectKey, new Uint8Array());
    sqlite.exec("UPDATE avatar_object SET state = 'uploading'");
    assert.equal((await page({ target: "avatar_registry", cursor: "" })).status, 409);
    sqlite.exec("UPDATE avatar_object SET state = 'ready'");
    sqlite
      .prepare("UPDATE user SET image = ? WHERE id = 'owner'")
      .run(`https://api.example.test/avatars/owner?v=${generation}`);
    assert.equal((await page({ target: "avatar_references", cursor: "" })).status, 409);
    assert.equal((await page({ target: "avatar_registry", cursor: "" })).status, 409);
    sqlite
      .prepare("UPDATE user SET image = ? WHERE id = 'owner'")
      .run("https://api.example.test/avatars/owner?v=malformed");
    assert.equal((await page({ target: "avatar_references", cursor: "" })).status, 409);
    sqlite
      .prepare("UPDATE user SET image = ? WHERE id = 'owner'")
      .run(`https://api.example.test/api/avatars/owner?v=${generation}`);
    assert.equal((await page({ target: "avatar_references", cursor: "" })).status, 409);
  } finally {
    sqlite.close();
  }
});

test("avatar verification visits every user, registry and object page", async () => {
  const { sqlite, objects, addAvatar, verify, pageQueries } = fixture();
  try {
    let last = "";
    for (let index = 1; index <= 101; index += 1) {
      const id = `owner-${String(index).padStart(3, "0")}`;
      sqlite
        .prepare("INSERT INTO user(id,name,email) VALUES (?, 'Owner', ?)")
        .run(id, id + "@example.test");
      last = addAvatar(index, id).objectKey;
    }
    assert.equal((await verify()).avatars, 101);
    assert.ok(Math.max(...pageQueries) <= 101);
    objects.delete(last);
    await assert.rejects(verify(), /verification page failed/);
  } finally {
    sqlite.close();
  }
});
