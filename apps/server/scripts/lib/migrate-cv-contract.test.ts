import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { createEmptyCvDocument, parseCvDocument } from "@working-cv/cv-document";
import { createCvDocumentCipher, encryptedCvDocumentKeyId } from "../../src/cv-document-crypto";
import {
  applyStoredCvMigration,
  contractMigrationCompareAndSwapSql,
  contractMigrationCompareAndSwapQuery,
  contractMigrationSelectSql,
  contractMigrationSelectQuery,
  contractMigrationTargets,
  normalizeStoredCvPayload,
  prepareStoredCvMigration,
  type ContractMigrationPlan,
  type ContractMigrationTarget,
  type StoredContractDocument,
} from "./migrate-cv-contract";

const secret = "private-personal-content-never-logged";
const legacy = {
  ...createEmptyCvDocument(),
  profile: { displayName: secret, skills: ["TypeScript"], website: "" },
  appearance: { background: "lavender", decoration: "dots" },
  positions: [
    {
      id: "position",
      company: "Example",
      role: "Engineer",
      employmentType: "full-time",
      startDate: "",
      endDate: "",
    },
  ],
  positionOrder: ["position"],
  projects: [{ id: "project", title: "Project", showInCv: false, url: "" }],
  projectOrder: ["project"],
  educations: [{ id: "education", institution: "School" }],
  educationOrder: ["education"],
  certifications: [{ id: "certification", issuer: "Issuer", name: "Certification", url: "" }],
  certificationOrder: ["certification"],
  skillGroups: [{ id: "group", name: "Languages", skills: ["TypeScript"] }],
  skillGroupOrder: ["group"],
};

async function fixture() {
  const database = new DatabaseSync(":memory:");
  const directory = new URL("../../drizzle/", import.meta.url);
  for (const file of readdirSync(directory)
    .filter((name) => name.endsWith(".sql"))
    .sort())
    database.exec(readFileSync(new URL(file, directory), "utf8"));
  database.exec(
    "INSERT INTO user (id,name,email) VALUES ('owner','Owner','owner@example.test'), ('other','Other','other@example.test')",
  );
  const keyring = {
    activeKeyId: "v2",
    keys: {
      v1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
      v2: "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE",
    },
  };
  const originalCipher = await createCvDocumentCipher({ ...keyring, activeKeyId: "v1" });
  const cipher = {
    decrypt: (payload: string, userId: string, version: number) =>
      originalCipher.decrypt(payload, userId, version),
    encrypt: async (payload: string, userId: string, version: number, keyId: string) =>
      (await createCvDocumentCipher({ ...keyring, activeKeyId: keyId })).encrypt(
        payload,
        userId,
        version,
      ),
  };
  const payload = await originalCipher.encrypt(JSON.stringify(legacy), "owner", 1);
  database
    .prepare(
      "INSERT INTO cv_document (user_id,payload,version,revision,updated_at) VALUES ('owner',?,1,7,42)",
    )
    .run(payload);
  database
    .prepare(
      "INSERT INTO cv_document_revision (user_id,revision,payload,version,source,created_at) VALUES ('owner',6,?,1,'baseline',41)",
    )
    .run(payload);
  database
    .prepare(
      "INSERT INTO cv_variant (id,user_id,name,locale,payload,version,created_at,updated_at) VALUES ('variant','owner','Saved','en',?,1,40,41)",
    )
    .run(payload);
  database
    .prepare(
      "INSERT INTO public_cv (user_id,payload,version,document_revision,discoverable,public_url_enabled,share_token) VALUES ('owner',?,1,5,0,0,?)",
    )
    .run(
      JSON.stringify({ ...legacy, profile: { displayName: "Published snapshot", skills: [] } }),
      "a".repeat(22),
    );
  const plans: ContractMigrationPlan[] = [];
  const list = async (target: ContractMigrationTarget, cursor: string) =>
    database
      .prepare(contractMigrationSelectSql(target, cursor, 1))
      .all()
      .map((row): StoredContractDocument => ({
        id: String(row.id),
        userId: String(row.userId),
        payload: String(row.payload),
        version: Number(row.version),
        revision: row.revision === null ? null : Number(row.revision),
      }));
  const stage = async (plan: ContractMigrationPlan) => {
    plans.push(plan);
  };
  async function* staged() {
    yield* plans;
  }
  const apply = () =>
    applyStoredCvMigration(
      staged(),
      async (plan) => database.prepare(contractMigrationCompareAndSwapSql(plan)).all().length === 1,
    );
  return { database, cipher, payload, plans, list, stage, apply };
}

test("normalizes only explicit legacy rules while retaining false visibility and all content", () => {
  const result = normalizeStoredCvPayload(JSON.stringify(legacy));
  const document = parseCvDocument(JSON.parse(result.payload));
  assert.equal(document.profile?.displayName, secret);
  assert.equal(document.profile?.website, null);
  assert.deepEqual(document.appearance, { backgroundColor: "#F8F5FF" });
  assert.equal(document.positions[0]?.showInCv, true);
  assert.equal(document.positions[0]?.startDate, null);
  assert.equal(document.educations?.[0]?.showInCv, true);
  assert.equal(document.certifications?.[0]?.showInCv, true);
  assert.equal(document.projects[0]?.showInCv, false);
  assert.equal(document.projects[0]?.url, null);
  assert.ok(!Object.hasOwn(document, "skillGroups"));
  assert.ok(!Object.hasOwn(document.profile ?? {}, "skills"));
  assert.equal(normalizeStoredCvPayload(result.payload).changed, false);
});

test("converts only the exact empty object into an empty document", () => {
  assert.deepEqual(JSON.parse(normalizeStoredCvPayload("{}").payload), createEmptyCvDocument());
  assert.throws(
    () => normalizeStoredCvPayload('{"profile":null}'),
    /unsupported document contract/,
  );
});

test("fails rather than guessing unknown fields, appearance, skill types, URLs, dates or visibility", () => {
  for (const value of [
    { ...legacy, unexpected: secret },
    { ...legacy, appearance: { background: "unknown", decoration: "dots" } },
    { ...legacy, profile: { skills: [{ unknown: secret }] } },
    { ...legacy, skillGroups: [{ unknown: secret }] },
    { ...legacy, profile: { website: "javascript:alert(1)" } },
    { ...legacy, positions: [{ ...legacy.positions[0], startDate: "invalid" }] },
    { ...legacy, positions: [{ ...legacy.positions[0], showInCv: null }] },
  ])
    assert.throws(
      () => normalizeStoredCvPayload(JSON.stringify(value)),
      (error: unknown) =>
        error instanceof Error &&
        error.message === "Stored CV has an unsupported document contract",
    );
});

test("validates all four SQLite tables before writes and preserves encryption, revisions, publication metadata and independent snapshots", async () => {
  const { database, cipher, plans, list, stage, apply, payload } = await fixture();
  try {
    const counts = await prepareStoredCvMigration({ list, stage, cipher });
    assert.equal(plans.length, 4);
    assert.equal(counts.cv_document?.changed, 1);
    assert.equal(database.prepare("SELECT payload FROM cv_document").get()?.payload, payload);
    assert.equal(await apply(), 4);
    const current = database.prepare("SELECT payload,revision,updated_at FROM cv_document").get();
    assert.equal(current?.revision, 7);
    assert.equal(current?.updated_at, 42);
    assert.equal(encryptedCvDocumentKeyId(String(current?.payload)), "v1");
    assert.ok(!String(current?.payload).includes(secret));
    assert.equal(
      parseCvDocument(JSON.parse(await cipher.decrypt(String(current?.payload), "owner", 1)))
        .profile?.displayName,
      secret,
    );
    const published = database
      .prepare(
        "SELECT payload,document_revision,discoverable,public_url_enabled,share_token FROM public_cv",
      )
      .get();
    assert.equal(
      parseCvDocument(JSON.parse(String(published?.payload))).profile?.displayName,
      "Published snapshot",
    );
    assert.equal(published?.document_revision, 5);
    assert.equal(published?.discoverable, 0);
    assert.equal(published?.public_url_enabled, 0);
    assert.equal(published?.share_token, "a".repeat(22));
    assert.equal(
      database.prepare("SELECT created_at FROM cv_document_revision").get()?.created_at,
      41,
    );
    const verified = await prepareStoredCvMigration({
      list,
      cipher,
      stage: async () => {
        assert.fail("A second run must be unchanged");
      },
    });
    assert.ok(Object.values(verified).every((value) => value.changed === 0 && value.scanned === 1));
  } finally {
    database.close();
  }
});

test("an unsupported later table prevents every write and never includes contents or owner IDs in diagnostics", async () => {
  const { database, cipher, payload, list, stage, plans } = await fixture();
  try {
    database
      .prepare("UPDATE public_cv SET payload=?")
      .run(JSON.stringify({ ...legacy, [secret]: "owner" }));
    await assert.rejects(
      prepareStoredCvMigration({ list, cipher, stage }),
      (error: unknown) =>
        error instanceof Error &&
        error.message.includes("public_cv") &&
        !error.message.includes(secret) &&
        !error.message.includes("owner"),
    );
    assert.equal(plans.length, 3);
    assert.equal(database.prepare("SELECT payload FROM cv_document").get()?.payload, payload);
  } finally {
    database.close();
  }
});

test("exact ciphertext and revision CAS both preserve concurrent current-document writes", async () => {
  const { database, cipher, list, stage, plans, payload } = await fixture();
  try {
    await prepareStoredCvMigration({ list, cipher, stage });
    const plan = plans.find(({ table }) => table === "cv_document");
    assert.ok(plan);
    database.prepare("UPDATE cv_document SET revision=8").run();
    assert.equal(database.prepare(contractMigrationCompareAndSwapSql(plan)).all().length, 0);
    database
      .prepare("UPDATE cv_document SET revision=7,payload=?")
      .run(
        await cipher.encrypt(
          JSON.stringify({ ...legacy, profile: { displayName: "Concurrent latest" } }),
          "owner",
          1,
          "v1",
        ),
      );
    assert.equal(database.prepare(contractMigrationCompareAndSwapSql(plan)).all().length, 0);
    assert.notEqual(database.prepare("SELECT payload FROM cv_document").get()?.payload, payload);
  } finally {
    database.close();
  }
});

test("CAS never recreates a deleted history, variant or publication and checks publication revision", async () => {
  const { database, cipher, list, stage, plans } = await fixture();
  try {
    await prepareStoredCvMigration({ list, cipher, stage });
    const published = plans.find(({ table }) => table === "public_cv");
    assert.ok(published);
    database.exec("UPDATE public_cv SET document_revision=6");
    assert.equal(database.prepare(contractMigrationCompareAndSwapSql(published)).all().length, 0);
    for (const plan of plans.filter(({ table }) => table !== "cv_document")) {
      database.exec(`DELETE FROM ${plan.table}`);
      assert.equal(database.prepare(contractMigrationCompareAndSwapSql(plan)).all().length, 0);
    }
  } finally {
    database.close();
  }
});

test("the CLI rejects unknown arguments without echoing supplied sensitive text", () => {
  let diagnostic = "";
  try {
    execFileSync(
      process.execPath,
      [
        "--import",
        "tsx",
        new URL("../migrate-stored-cv-contract.ts", import.meta.url).pathname,
        "--local",
        `--${secret}`,
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
    assert.fail("Unknown options must fail");
  } catch (error: unknown) {
    if (!error || typeof error !== "object" || !("stderr" in error)) throw error;
    diagnostic = String(error.stderr);
  }
  assert.ok(diagnostic.includes('"status":"failed"'));
  assert.ok(!diagnostic.includes(secret));
});

test("bound remote queries keep large private payloads out of SQL and enforce SQLite CAS", async () => {
  const { database, cipher, list, stage, plans } = await fixture();
  try {
    await prepareStoredCvMigration({ list, cipher, stage });
    const existing = plans.find(({ table }) => table === "cv_document");
    assert.ok(existing);
    const largePayload = await cipher.encrypt(
      JSON.stringify({ ...createEmptyCvDocument(), profile: { bio: "x".repeat(200_000) } }),
      "owner",
      1,
      "v1",
    );
    database.prepare("UPDATE cv_document SET payload=?").run(largePayload);
    const plan = { ...existing, document: { ...existing.document, payload: largePayload } };
    const selection = contractMigrationSelectQuery(contractMigrationTargets[0], "");
    assert.equal(database.prepare(selection.sql).all(...selection.params).length, 1);
    const query = contractMigrationCompareAndSwapQuery(plan);
    assert.ok(query.sql.length < 500);
    assert.ok(!query.sql.includes(largePayload));
    assert.ok(!query.sql.includes(plan.payload));
    assert.ok(query.params.includes(largePayload));
    assert.equal(database.prepare(query.sql).all(...query.params).length, 1);
    assert.equal(database.prepare(query.sql).all(...query.params).length, 0);
    assert.equal(database.prepare("SELECT payload FROM cv_document").get()?.payload, plan.payload);
  } finally {
    database.close();
  }
});
