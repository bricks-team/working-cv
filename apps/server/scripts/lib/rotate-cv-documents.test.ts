import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { encryptedCvDocumentKeyId } from "../../src/cv-document-crypto";
import {
  rotateCvDocuments,
  rotationCompareAndSwapQuery,
  rotationCompareAndSwapSql,
  rotationTargets,
  type RotationDocument,
} from "./rotate-cv-documents";

test("binds large rotation payloads and preserves exact-payload conflict detection", () => {
  const database = new DatabaseSync(":memory:");
  const document = {
    id: "quoted'owner",
    userId: "quoted'owner",
    version: 1,
    payload: "old".repeat(100_000),
  };
  const payload = "new".repeat(100_000);
  const query = rotationCompareAndSwapQuery(rotationTargets[0], document, payload);
  try {
    database.exec(
      "CREATE TABLE cv_document (user_id TEXT PRIMARY KEY, payload TEXT, version INTEGER)",
    );
    database
      .prepare("INSERT INTO cv_document VALUES (?, ?, ?)")
      .run(document.id, document.payload, document.version);
    assert.ok(query.sql.length < 1_000);
    assert.equal(database.prepare(query.sql).all(...query.params).length, 1);
    assert.equal(database.prepare("SELECT payload FROM cv_document").get()?.payload, payload);
    assert.equal(database.prepare(query.sql).all(...query.params).length, 0);
  } finally {
    database.close();
  }
});

function fixture() {
  const encode = (text: string, keyId = "v1") => JSON.stringify({ keyId, text });
  const rows = new Map<string, RotationDocument>([
    ["a", { id: "a", payload: encode("initial"), userId: "owner", version: 1 }],
  ]);
  const dependencies = {
    activeKeyId: "v2",
    cipher: {
      decrypt: async (payload: string) => JSON.parse(payload).text as string,
      encrypt: async (payload: string) => encode(payload, "v2"),
    },
    compareAndSwap: async (document: RotationDocument, payload: string) => {
      if (rows.get(document.id)?.payload !== document.payload) return false;
      rows.set(document.id, { ...document, payload });
      return true;
    },
    keyId: (payload: string) => JSON.parse(payload).keyId as string,
    list: async (after: string) => [...rows.values()].filter(({ id }) => id > after).slice(0, 1),
    load: async (id: string) => rows.get(id) ?? null,
  };
  return { dependencies, encode, rows };
}

test("rejects plaintext documents before any rotation write", async () => {
  const { dependencies, rows } = fixture();
  const plaintext = JSON.stringify({ profile: { displayName: "Private document content" } });
  rows.set("a", { id: "a", userId: "owner", version: 1, payload: plaintext });
  dependencies.keyId = encryptedCvDocumentKeyId;
  let writes = 0;
  dependencies.compareAndSwap = async () => {
    writes += 1;
    return true;
  };

  await assert.rejects(rotateCvDocuments(dependencies), {
    message: "Invalid encrypted CV document",
  });
  assert.equal(writes, 0);
  assert.equal(rows.get("a")?.payload, plaintext);
});

test("re-reads and rotates a concurrent edit instead of replacing it with a stale snapshot", async () => {
  const { dependencies, encode, rows } = fixture();
  const compareAndSwap = dependencies.compareAndSwap;
  let concurrentEdit = true;
  dependencies.compareAndSwap = async (document, payload) => {
    if (concurrentEdit) {
      rows.set(document.id, { ...document, payload: encode("latest edit") });
      concurrentEdit = false;
    }
    return compareAndSwap(document, payload);
  };
  assert.deepEqual(await rotateCvDocuments(dependencies), {
    conflicts: 1,
    rotated: 1,
    verified: 1,
  });
  assert.equal(rows.get("a")?.payload, encode("latest edit", "v2"));
});

test("does not recreate a document deleted during rotation", async () => {
  const { dependencies, rows } = fixture();
  dependencies.compareAndSwap = async (document) => {
    rows.delete(document.id);
    return false;
  };
  assert.deepEqual(await rotateCvDocuments(dependencies), {
    conflicts: 1,
    rotated: 0,
    verified: 0,
  });
  assert.equal(rows.size, 0);
});

test("bounds conflict retries and leaves the newest document intact", async () => {
  const { dependencies, encode, rows } = fixture();
  let edits = 0;
  dependencies.compareAndSwap = async (document) => {
    rows.set(document.id, { ...document, payload: encode(`edit ${++edits}`) });
    return false;
  };
  await assert.rejects(rotateCvDocuments(dependencies), /conflicted repeatedly/);
  assert.equal(edits, 5);
  assert.equal(rows.get("a")?.payload, encode("edit 5"));
});

test("fails verification when an old-key writer changes an already scanned document", async () => {
  const { dependencies, encode, rows } = fixture();
  const list = dependencies.list;
  let finishedFirstScan = false;
  dependencies.list = async (after) => {
    if (after === "a" && !finishedFirstScan) {
      finishedFirstScan = true;
      rows.set("a", { id: "a", payload: encode("late edit"), userId: "owner", version: 1 });
    }
    return list(after);
  };
  await assert.rejects(rotateCvDocuments(dependencies), /still uses an inactive key/);
});

test("validates active-key ciphertext rather than trusting the envelope label", async () => {
  const { dependencies, encode, rows } = fixture();
  rows.set("a", { id: "a", payload: encode("corrupted", "v2"), userId: "owner", version: 1 });
  dependencies.cipher.decrypt = async () => {
    throw new Error("Authentication failed");
  };
  await assert.rejects(rotateCvDocuments(dependencies), /Authentication failed/);
});

test("rotates each document in a full page with its own retry budget", async () => {
  const { dependencies, encode, rows } = fixture();
  for (let index = 0; index < 8; index += 1) {
    const id = `row-${index}`;
    rows.set(id, { id, payload: encode(`text-${index}`), userId: "owner", version: 1 });
  }
  dependencies.list = async (after) => [...rows.values()].filter(({ id }) => id > after);
  assert.deepEqual(await rotateCvDocuments(dependencies), {
    conflicts: 0,
    rotated: 9,
    verified: 9,
  });
});

test("the executable SQLite update rejects a stale read even when its key ID and schema version match", () => {
  const database = new DatabaseSync(":memory:");
  const id = "quoted'owner";
  const oldPayload = JSON.stringify({ keyId: "v1", text: "old" });
  const latestPayload = JSON.stringify({ keyId: "v1", text: "latest" });
  const rotatedPayload = JSON.stringify({ keyId: "v2", text: "latest" });
  try {
    database.exec(
      "CREATE TABLE cv_document (user_id TEXT PRIMARY KEY, payload TEXT, version INTEGER);",
    );
    database.prepare("INSERT INTO cv_document VALUES (?, ?, 1)").run(id, oldPayload);
    const stale = { id, userId: id, payload: oldPayload, version: 1 };
    database.prepare("UPDATE cv_document SET payload = ? WHERE user_id = ?").run(latestPayload, id);
    assert.equal(
      database.prepare(rotationCompareAndSwapSql(rotationTargets[0], stale, rotatedPayload)).all()
        .length,
      0,
    );
    assert.equal(database.prepare("SELECT payload FROM cv_document").get()?.payload, latestPayload);
    assert.equal(
      database
        .prepare(
          rotationCompareAndSwapSql(
            rotationTargets[0],
            { ...stale, payload: latestPayload },
            rotatedPayload,
          ),
        )
        .all().length,
      1,
    );
    assert.equal(
      database.prepare("SELECT payload FROM cv_document").get()?.payload,
      rotatedPayload,
    );
  } finally {
    database.close();
  }
});
