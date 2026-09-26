import { describe, expect, it, vi } from "vitest";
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
  it("keeps the D1 snapshot when another save completes while image metadata is read", async () => {
    const { context, sqlite, bindings, binding } = await fixture();
    try {
      const imageId = "11111111-1111-4111-8111-111111111111";
      const objectKey = "cv-images/owner/" + imageId + ".22222222-2222-4222-8222-222222222222.webp";
      const initial = { ...createEmptyCvDocument(), profile: { displayName: "Initial" } };
      const changed = { ...createEmptyCvDocument(), profile: { displayName: "Changed" } };
      const encrypt = (value: unknown) =>
        context.documentCipher.encrypt(JSON.stringify(value), "owner", 1);
      sqlite
        .prepare("INSERT INTO cv_document (user_id,payload,version) VALUES ('owner',?,1)")
        .run(await encrypt(initial));
      sqlite
        .prepare(
          "INSERT INTO cv_image (user_id,image_id,object_key,state,operation_id) VALUES ('owner',?,?,'ready','upload')",
        )
        .run(imageId, objectKey);
      const changedPayload = await encrypt(changed);
      bindings.AVATARS.head.mockImplementationOnce(async () => {
        sqlite
          .prepare("UPDATE cv_document SET payload = ?, revision = 2 WHERE user_id = 'owner'")
          .run(changedPayload);
        sqlite.prepare("UPDATE user SET name = 'Changed' WHERE id = 'owner'").run();
        return { size: 12 } as R2Object;
      });
      const batch = vi.spyOn(binding, "batch");
      const snapshot = await loadRuntimeAccountExport(bindings, "owner");
      expect(batch).toHaveBeenCalledOnce();
      expect(snapshot?.data.cvDocument).toMatchObject({ payload: initial, revision: 1 });
      expect(snapshot?.data.account.name).toBe("Owner");
      expect(snapshot?.imageKeys.get(imageId)).toBe(objectKey);
      expect(bindings.AVATARS.list).not.toHaveBeenCalled();
    } finally {
      sqlite.close();
    }
  });

  it("fails if a captured managed avatar disappears before it is downloaded", async () => {
    const { sqlite, bindings } = await fixture();
    try {
      sqlite
        .prepare("UPDATE user SET image = ? WHERE id = 'owner'")
        .run("https://api.example.com/avatars/owner?v=22222222-2222-4222-8222-222222222222");
      const snapshot = await loadRuntimeAccountExport(bindings, "owner");
      if (!snapshot) throw new Error("Missing account");
      sqlite.exec("UPDATE user SET image = NULL WHERE id = 'owner'");
      await expect(
        new Response(createRuntimeAccountBackupStream(bindings, "owner", snapshot)).text(),
      ).rejects.toThrow("backup avatar is missing");
    } finally {
      sqlite.close();
    }
  });

  it("loads the captured avatar generation after the account changes to a newer one", async () => {
    const { sqlite, bindings } = await fixture();
    const original = "22222222-2222-4222-8222-222222222222";
    const next = "33333333-3333-4333-8333-333333333333";
    try {
      sqlite
        .prepare("UPDATE user SET image = ? WHERE id = 'owner'")
        .run(`https://api.example.com/avatars/owner?v=${original}`);
      const snapshot = await loadRuntimeAccountExport(bindings, "owner");
      if (!snapshot) throw new Error("Missing account");
      sqlite
        .prepare("UPDATE user SET image = ? WHERE id = 'owner'")
        .run(`https://api.example.com/avatars/owner?v=${next}`);
      bindings.AVATARS.get.mockImplementation(async (key) => {
        if (key !== `avatars/owner/${original}`) throw new Error("Wrong avatar generation");
        return {
          arrayBuffer: async () => new TextEncoder().encode("RIFF0000WEBP").buffer,
          httpMetadata: { contentType: "image/webp" },
        } as R2ObjectBody;
      });
      const exported = JSON.parse(
        await new Response(createRuntimeAccountBackupStream(bindings, "owner", snapshot)).text(),
      );
      expect(exported.account.image).toContain(original);
      expect(exported.avatar.size).toBe(12);
      expect(bindings.AVATARS.get).toHaveBeenCalledWith(`avatars/owner/${original}`);
    } finally {
      sqlite.close();
    }
  });

  it("fails the download if a document refers to an image absent from the same snapshot", async () => {
    const { context, sqlite, bindings } = await fixture();
    try {
      const document = createEmptyCvDocument();
      document.projects = [
        {
          id: "p",
          title: "Project",
          showInCv: true,
          images: [{ id: "11111111-1111-4111-8111-111111111111", width: 1, height: 1 }],
        },
      ];
      document.projectOrder = ["p"];
      const payload = await context.documentCipher.encrypt(JSON.stringify(document), "owner", 1);
      sqlite
        .prepare("INSERT INTO cv_document (user_id,payload,version) VALUES ('owner',?,1)")
        .run(payload);
      const snapshot = await loadRuntimeAccountExport(bindings, "owner");
      if (!snapshot) throw new Error("Missing account");
      await expect(
        new Response(createRuntimeAccountBackupStream(bindings, "owner", snapshot)).text(),
      ).rejects.toThrow("missing from its snapshot");
    } finally {
      sqlite.close();
    }
  });

  it.each(["history", "saved-version"])(
    "fails the download if a captured %s disappears",
    async (source) => {
      const { context, sqlite, bindings } = await fixture();
      try {
        const payload = await context.documentCipher.encrypt(
          JSON.stringify(createEmptyCvDocument()),
          "owner",
          1,
        );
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
        const snapshot = await loadRuntimeAccountExport(bindings, "owner");
        if (!snapshot) throw new Error("Missing account");
        sqlite.exec(
          source === "history" ? "DELETE FROM cv_document_revision" : "DELETE FROM cv_variant",
        );
        await expect(
          new Response(createRuntimeAccountBackupStream(bindings, "owner", snapshot)).text(),
        ).rejects.toThrow("missing");
      } finally {
        sqlite.close();
      }
    },
  );

  it("does not combine captured saved-version metadata with a subsequently changed payload", async () => {
    const { context, sqlite, bindings } = await fixture();
    try {
      const encrypt = (name: string) =>
        context.documentCipher.encrypt(
          JSON.stringify({ ...createEmptyCvDocument(), profile: { displayName: name } }),
          "owner",
          1,
        );
      sqlite
        .prepare(
          "INSERT INTO cv_variant (id,user_id,name,locale,payload,version) VALUES ('saved','owner','Original name','en',?,1)",
        )
        .run(await encrypt("Original"));
      const snapshot = await loadRuntimeAccountExport(bindings, "owner");
      if (!snapshot) throw new Error("Missing account");
      sqlite
        .prepare("UPDATE cv_variant SET payload = ?, name = 'Changed name' WHERE id = 'saved'")
        .run(await encrypt("Changed"));
      await expect(
        new Response(createRuntimeAccountBackupStream(bindings, "owner", snapshot)).text(),
      ).rejects.toThrow("missing");
      expect(snapshot.data.savedVersions[0]?.name).toBe("Original name");
      expect(snapshot.data.savedVersions[0]).not.toHaveProperty("nonce");
    } finally {
      sqlite.close();
    }
  });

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
      expect(manifest?.data.cvDocument?.payload).toEqual(document);
      expect(manifest?.data.publicCv?.payload).toEqual(published);
    } finally {
      sqlite.close();
    }
  });
});
