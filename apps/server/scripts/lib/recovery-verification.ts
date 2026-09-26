import { createHash } from "node:crypto";
import { z } from "zod";
import { parseCvDocumentPayload, cvDocumentImageIds } from "@working-cv/cv-document";
import { encryptedCvDocumentKeyId, type CvDocumentCipher } from "../../src/cv-document-crypto";
import { getManagedAvatarObjectKey } from "../../src/avatar-shared";
import { assertCurrentAvatar, type StoredAvatar } from "./verify-stored-avatars";
import { isCvImageObjectKey } from "../../src/cv-image-key";
import { forEachBatch } from "./for-each-batch";

export const recoveryManifestSchema = z.strictObject({
  version: z.literal(1),
  bookmark: z.string().min(1),
  checkpointAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  databaseSha256: z.string().regex(/^[a-f0-9]{64}$/),
  requiredKeyIds: z.array(z.string().regex(/^[A-Za-z0-9_-]{1,32}$/)),
  assets: z.array(
    z.strictObject({
      key: z
        .string()
        .min(1)
        .refine(
          (key) =>
            !key.startsWith("/") &&
            !key.split(/[\\/]/).some((part) => part === ".." || part === "." || part === ""),
        ),
      sha256: z.string().regex(/^[a-f0-9]{64}$/),
    }),
  ),
});

export const deletionLedgerSchema = z.array(
  z.strictObject({
    userIdHash: z.string().regex(/^[a-f0-9]{64}$/),
    deletedAt: z.iso.datetime(),
  }),
);

interface RecoveryDocument {
  userId: string;
  payload: string;
  version: number;
}

export function sha256(bytes: Uint8Array) {
  return createHash("sha256").update(bytes).digest("hex");
}

export async function verifyRecoveryData({
  assets,
  authOrigin,
  avatars = [],
  cipher,
  deletionLedger,
  documents,
  images = [],
  manifest,
  publicDocuments = [],
  users,
}: {
  assets: (key: string) => Promise<Uint8Array>;
  authOrigin: string;
  avatars?: readonly StoredAvatar[];
  cipher: CvDocumentCipher;
  deletionLedger: z.infer<typeof deletionLedgerSchema>;
  documents: readonly RecoveryDocument[];
  images?: readonly { userId: string; imageId: string; objectKey: string; state: string }[];
  manifest: z.infer<typeof recoveryManifestSchema>;
  publicDocuments?: readonly { userId: string; payload: string; version: number }[];
  users: readonly { id: string; image: string | null; deletionRequestedAt: number | null }[];
}) {
  if (!["http:", "https:"].includes(new URL(authOrigin).protocol))
    throw new Error("Invalid recovery avatar origin");
  if (Date.now() - new Date(manifest.checkpointAt).getTime() > 30 * 24 * 60 * 60 * 1000) {
    throw new Error(
      "Recovery checkpoint is older than the supported deletion-ledger recovery window",
    );
  }
  const deleted = new Set(deletionLedger.map(({ userIdHash }) => userIdHash));
  const owners = new Set(users.map(({ id }) => id));
  const usersById = new Map(users.map((user) => [user.id, user]));
  if (
    users.some(
      ({ id, deletionRequestedAt }) =>
        deleted.has(sha256(new TextEncoder().encode(id))) || deletionRequestedAt != null,
    )
  ) {
    throw new Error("Restored data contains a deleted or pending-deletion account");
  }
  const assetKeys = new Set(manifest.assets.map(({ key }) => key));
  if (assetKeys.size !== manifest.assets.length)
    throw new Error("Recovery manifest has duplicate assets");
  await forEachBatch(manifest.assets, async (asset) => {
    const owner = /^(?:avatars|cv-images)\/([^/]+)(?:\/|$)/.exec(asset.key)?.[1];
    if (owner && (!owners.has(owner) || deleted.has(sha256(new TextEncoder().encode(owner))))) {
      throw new Error("Restored asset belongs to a deleted or missing account");
    }
    if (sha256(await assets(asset.key)) !== asset.sha256)
      throw new Error("Restored asset checksum mismatch");
  });
  const actualKeyIds = new Set<string>();
  const requiredAssets = new Set<string>();
  const imageObjects = new Map<string, string>();
  const registeredAssets = new Set<string>();
  for (const image of images) {
    if (!owners.has(image.userId) || image.state !== "ready") {
      throw new Error("Restored image registry contains an inactive owner or unfinished operation");
    }
    if (!isCvImageObjectKey(image.userId, image.imageId, image.objectKey))
      throw new Error("Restored image registry has an invalid object key");
    const identity = JSON.stringify([image.userId, image.imageId]);
    if (imageObjects.has(identity))
      throw new Error("Restored image registry has duplicate identities");
    imageObjects.set(identity, image.objectKey);
    registeredAssets.add(image.objectKey);
    requiredAssets.add(image.objectKey);
  }
  for (const key of assetKeys) {
    if (key.startsWith("cv-images/") && !registeredAssets.has(key))
      throw new Error("Restored CV image has no registry entry");
  }
  function requireDocumentAssets(payload: string, userId: string, version: number) {
    if (!owners.has(userId)) throw new Error("Restored document has no active owner");
    const parsed = parseCvDocumentPayload(payload, version);
    for (const imageId of cvDocumentImageIds(parsed)) {
      const objectKey = imageObjects.get(JSON.stringify([userId, imageId]));
      if (!objectKey) throw new Error("Restored CV references an image missing from its registry");
      requiredAssets.add(objectKey);
    }
  }
  await forEachBatch(documents, async (document) => {
    if (!owners.has(document.userId)) throw new Error("Restored document has no active owner");
    const keyId = encryptedCvDocumentKeyId(document.payload);
    if (!keyId) throw new Error("Restored document is not encrypted");
    actualKeyIds.add(keyId);
    const plaintext = await cipher.decrypt(document.payload, document.userId, document.version);
    requireDocumentAssets(plaintext, document.userId, document.version);
  });
  for (const document of publicDocuments)
    requireDocumentAssets(document.payload, document.userId, document.version);
  const avatarKeys = new Set<string>();
  for (const avatar of avatars) {
    const key = assertCurrentAvatar(avatar, usersById.get(avatar.userId), authOrigin);
    if (avatarKeys.has(key)) throw new Error("Restored avatars contain duplicate objects");
    avatarKeys.add(key);
    requiredAssets.add(key);
  }
  for (const user of users) {
    const key = getManagedAvatarObjectKey(user.image, user.id, authOrigin);
    if (key && !avatarKeys.has(key))
      throw new Error("Restored account avatar is missing from its registry");
  }
  for (const key of assetKeys) {
    if (key.startsWith("avatars/") && !avatarKeys.has(key))
      throw new Error("Restored avatar has no current registry entry");
  }
  for (const key of requiredAssets) {
    if (!assetKeys.has(key))
      throw new Error("Restored CV references an asset missing from the recovery manifest");
  }
  if ([...actualKeyIds].some((key) => !manifest.requiredKeyIds.includes(key))) {
    throw new Error("Recovery manifest omits an encryption key required by restored documents");
  }
  return {
    assets: assetKeys.size,
    documents: documents.length,
    keys: actualKeyIds.size,
    users: users.length,
  };
}
