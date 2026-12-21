import { getManagedAvatarObjectKey } from "../../src/media/avatar/shared";

export interface StoredAvatar {
  userId: string;
  objectKey: string;
  avatarUrl: string;
  state: string;
}
interface AvatarOwner {
  id: string;
  image: string | null;
  deletionRequestedAt: number | null;
}
interface JoinedAvatar extends StoredAvatar {
  ownerId: string | null;
  ownerImage: string | null;
  deletionRequestedAt: number | null;
}
const avatarSelect =
  "SELECT avatar_object.user_id AS userId, object_key AS objectKey, avatar_url AS avatarUrl, state, user.id AS ownerId, user.image AS ownerImage, user.deletion_requested_at AS deletionRequestedAt FROM avatar_object LEFT JOIN user ON user.id = avatar_object.user_id";

export function assertCurrentAvatar(
  avatar: StoredAvatar | null,
  owner: AvatarOwner | undefined,
  authOrigin: string,
) {
  if (
    !avatar ||
    !owner ||
    owner.id !== avatar.userId ||
    owner.deletionRequestedAt !== null ||
    avatar.state !== "ready" ||
    owner.image !== avatar.avatarUrl ||
    getManagedAvatarObjectKey(owner.image, owner.id, authOrigin) !== avatar.objectKey
  )
    throw new Error("Avatar registry does not match the current account image");
  return avatar.objectKey;
}

export async function verifyStoredAvatars({
  database,
  bucket,
  authOrigin,
  target,
  cursor,
  assertActive,
}: {
  database: Pick<D1Database, "prepare">;
  bucket: Pick<R2Bucket, "head" | "list">;
  authOrigin: string;
  target: "avatar_references" | "avatar_registry" | "avatar_objects";
  cursor: string;
  assertActive: () => void;
}) {
  const origin = new URL(authOrigin);
  if (!["http:", "https:"].includes(origin.protocol)) throw new Error("Invalid avatar origin");
  function verifyJoined(avatar: JoinedAvatar | null) {
    const owner = avatar?.ownerId
      ? {
          id: avatar.ownerId,
          image: avatar.ownerImage,
          deletionRequestedAt: avatar.deletionRequestedAt,
        }
      : undefined;
    return assertCurrentAvatar(avatar, owner, origin.origin);
  }
  assertActive();
  if (target === "avatar_objects") {
    const page = await bucket.list({ prefix: "avatars/", limit: 100, cursor: cursor || undefined });
    await page.objects.reduce<Promise<void>>(async (previous, object) => {
      await previous;
      assertActive();
      verifyJoined(
        await database
          .prepare(avatarSelect + " WHERE object_key = ?")
          .bind(object.key)
          .first<JoinedAvatar>(),
      );
    }, Promise.resolve());
    return {
      count: page.objects.length,
      cursor: page.truncated ? page.cursor : cursor,
      done: !page.truncated,
    };
  }
  if (target === "avatar_registry") {
    const page = await database
      .prepare(avatarSelect + " WHERE object_key > ? ORDER BY object_key LIMIT 100")
      .bind(cursor)
      .all<JoinedAvatar>();
    if (!page.success) throw new Error("Avatar registry query failed");
    await page.results.reduce<Promise<void>>(async (previous, avatar) => {
      await previous;
      assertActive();
      const key = verifyJoined(avatar);
      if (!(await bucket.head(key))) throw new Error("Registered avatar is missing");
    }, Promise.resolve());
    return {
      count: page.results.length,
      cursor: page.results.at(-1)?.objectKey ?? cursor,
      done: page.results.length < 100,
    };
  }
  const page = await database
    .prepare(
      "SELECT id, image, deletion_requested_at AS deletionRequestedAt FROM user WHERE id > ? ORDER BY id LIMIT 100",
    )
    .bind(cursor)
    .all<AvatarOwner>();
  if (!page.success) throw new Error("Avatar reference query failed");
  await page.results.reduce<Promise<void>>(async (previous, owner) => {
    await previous;
    assertActive();
    const key = getManagedAvatarObjectKey(owner.image, owner.id, origin.origin);
    if (!key) return;
    const avatar = await database
      .prepare(
        "SELECT user_id AS userId, object_key AS objectKey, avatar_url AS avatarUrl, state FROM avatar_object WHERE object_key = ?",
      )
      .bind(key)
      .first<StoredAvatar>();
    assertCurrentAvatar(avatar, owner, origin.origin);
    if (!(await bucket.head(key))) throw new Error("Referenced avatar is missing");
  }, Promise.resolve());
  return {
    count: page.results.length,
    cursor: page.results.at(-1)?.id ?? cursor,
    done: page.results.length < 100,
  };
}
