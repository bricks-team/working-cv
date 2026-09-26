import { expect, it } from "vitest";
import { accountBackupMaxBytes, createEmptyCvDocument } from "@working-cv/cv-document";
import type { AccountExport } from "./account";
import { createAccountBackupStream } from "./account-backup";
import { parseDocumentPayload } from "./cv-documents";

it("fits the largest supported document and media counts within the shared import limit", async () => {
  const document = createEmptyCvDocument();
  document.profile = { displayName: "Large document", bio: "x".repeat(1000) };
  document.projects = Array.from({ length: 20 }, (_, index) => ({
    id: "p" + index,
    title: "Project",
    showInCv: true,
    description: "x".repeat(49_000),
  }));
  document.projectOrder = document.projects.map(({ id }) => id);
  document.profile.bio += "x".repeat(999_900 - Buffer.byteLength(JSON.stringify(document)));
  const accepted = parseDocumentPayload(JSON.stringify(document), 1);
  expect(Buffer.byteLength(JSON.stringify(accepted))).toBe(999_900);
  const now = new Date(0);
  const data: AccountExport = {
    account: {
      createdAt: now,
      email: "owner@example.test",
      emailVerified: true,
      image: "https://api.example.test/avatars/owner?v=22222222-2222-4222-8222-222222222222",
      name: "Owner",
      preferredLocale: "auto",
      updatedAt: now,
      username: "owner",
    },
    authProviders: [],
    legalAcceptances: [],
    cvDocument: { payload: accepted, version: 1, revision: 50 },
    publicCv: {
      payload: accepted,
      version: 1,
      documentRevision: 50,
      discoverable: false,
      displayName: "Owner",
      headline: null,
      location: null,
      publicUrlEnabled: true,
    },
    exportedAt: now.toISOString(),
    format: "working-cv-account-export",
    version: 2,
    history: Array.from({ length: 50 }, (_, index) => ({
      revision: index + 1,
      version: 1,
      createdAt: now,
      source: "web",
    })),
    savedVersions: Array.from({ length: 20 }, (_, index) => ({
      id: "saved" + index,
      name: "Saved",
      locale: "en",
      version: 1,
      pdfOptions: null,
      updatedAt: now,
    })),
    images: Array.from({ length: 60 }, (_, index) => ({
      id: "00000000-0000-4000-8000-" + String(index).padStart(12, "0"),
      size: 750 * 1024,
    })),
  };
  function imageBytes(size: number) {
    const bytes = Buffer.alloc(size);
    bytes.set(Buffer.from("RIFF0000WEBP"));
    return bytes;
  }
  async function image(size: number) {
    const bytes = imageBytes(size);
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    return {
      base64: bytes.toString("base64"),
      sha256: Buffer.from(digest).toString("hex"),
      size,
      contentType: "image/webp",
    };
  }
  const gallery = await image(750 * 1024);
  const avatar = await image(1024 * 1024);
  const stream = createAccountBackupStream(data, {
    loadHistory: async (entry) => ({ ...entry, payload: accepted }),
    loadVersion: async (entry) => ({ ...entry, payload: accepted }),
    loadImage: async (id) => ({ ...gallery, id }),
    loadAvatar: async () => avatar,
  });
  let total = 0;
  for await (const chunk of stream) total += chunk.byteLength;
  expect(total).toBeGreaterThan(128 * 1024 * 1024);
  expect(total).toBeLessThan(accountBackupMaxBytes);
});
