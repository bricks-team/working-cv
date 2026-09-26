import { describe, expect, it } from "vitest";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { loadRuntimeAccountExport } from "./account";
import { createRuntimeAccountBackupStream } from "./account-backup";
import { createDocumentTestContext } from "./testing/local-d1";
import { createTestR2 } from "./testing/test-r2";

async function fixture() {
  const database = await createDocumentTestContext();
  const bindings = {
    ...database.context.bindings,
    AVATARS: createTestR2(),
    BETTER_AUTH_SECRET: "valid-test-secret-at-least-32-characters",
    BETTER_AUTH_URL: "https://api.example.com",
    WEB_ORIGINS: "https://example.com",
    CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
    CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  };
  return { ...database, bindings };
}

describe("account export document contract", () => {
  it.each([
    "invalid-json",
    JSON.stringify({ ...createEmptyCvDocument(), profile: { skills: [] } }),
  ])(
    "rejects malformed or obsolete private payloads instead of returning a fallback value",
    async (plaintext) => {
      const { context, sqlite, bindings } = await fixture();
      try {
        const payload = await context.documentCipher.encrypt(plaintext, "owner", 1);
        sqlite
          .prepare("INSERT INTO cv_document (user_id,payload,version) VALUES ('owner',?,1)")
          .run(payload);
        await expect(loadRuntimeAccountExport(bindings, "owner")).rejects.toThrow(
          "Unsupported CV document",
        );
      } finally {
        sqlite.close();
      }
    },
  );

  it("rejects an obsolete public document during export", async () => {
    const { sqlite, bindings } = await fixture();
    try {
      sqlite
        .prepare("INSERT INTO public_cv (user_id,payload,version) VALUES ('owner',?,1)")
        .run("{}");
      await expect(loadRuntimeAccountExport(bindings, "owner")).rejects.toThrow(
        "Unsupported CV document",
      );
    } finally {
      sqlite.close();
    }
  });

  it.each(["history", "saved-version"])(
    "validates the current document contract while streaming %s",
    async (source) => {
      const { context, sqlite, bindings } = await fixture();
      try {
        const payload = await context.documentCipher.encrypt("{}", "owner", 1);
        if (source === "history")
          sqlite
            .prepare(
              "INSERT INTO cv_document_revision (user_id,revision,payload,version,source) VALUES ('owner',1,?,1,'web')",
            )
            .run(payload);
        else
          sqlite
            .prepare(
              "INSERT INTO cv_variant (id,user_id,name,locale,payload,version) VALUES ('saved','owner','Saved','en',?,1)",
            )
            .run(payload);
        const manifest = await loadRuntimeAccountExport(bindings, "owner");
        if (!manifest) throw new Error("Missing fixture owner");
        const response = new Response(
          createRuntimeAccountBackupStream(bindings, "owner", manifest),
        );
        await expect(response.text()).rejects.toThrow("Unsupported CV document");
      } finally {
        sqlite.close();
      }
    },
  );

  it("exports supported current and public documents without changing their data", async () => {
    const { context, sqlite, bindings } = await fixture();
    try {
      const document = { ...createEmptyCvDocument(), profile: { displayName: "Current" } };
      const published = { ...createEmptyCvDocument(), profile: { displayName: "Published" } };
      const payload = await context.documentCipher.encrypt(JSON.stringify(document), "owner", 1);
      sqlite
        .prepare("INSERT INTO cv_document (user_id,payload,version) VALUES ('owner',?,1)")
        .run(payload);
      sqlite
        .prepare("INSERT INTO public_cv (user_id,payload,version) VALUES ('owner',?,1)")
        .run(JSON.stringify(published));
      const manifest = await loadRuntimeAccountExport(bindings, "owner");
      expect(manifest?.cvDocument?.payload).toEqual(document);
      expect(manifest?.publicCv?.payload).toEqual(published);
    } finally {
      sqlite.close();
    }
  });
});
