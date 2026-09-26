import { z } from "zod";

export const dataVerificationTargets = [
  "cv_document",
  "cv_document_revision",
  "cv_variant",
  "public_cv",
  "image_registry",
  "image_objects",
  "avatar_references",
  "avatar_registry",
  "avatar_objects",
] as const;
export type DataVerificationTarget = (typeof dataVerificationTargets)[number];
export const verificationCursorMaxLength = 2048;
export const dataVerificationRequest = z.strictObject({
  target: z.enum(dataVerificationTargets),
  cursor: z.string().max(verificationCursorMaxLength),
});
export type DataVerificationRequest = z.infer<typeof dataVerificationRequest>;
const pageSchema = dataVerificationRequest.extend({
  status: z.literal("verified"),
  count: z.number().int().min(0).max(100),
  done: z.boolean(),
});

export async function verifyAllDataPages(
  query: (request: DataVerificationRequest) => Promise<Response>,
  assertActive: () => void,
) {
  const counts = Object.fromEntries(dataVerificationTargets.map((target) => [target, 0])) as Record<
    DataVerificationTarget,
    number
  >;
  await dataVerificationTargets.reduce<Promise<void>>(async (previous, target) => {
    await previous;
    let cursor = "";
    while (true) {
      assertActive();
      // eslint-disable-next-line no-await-in-loop -- Each page depends on the preceding authenticated cursor.
      const response = await query({ target, cursor });
      if (!response.ok) throw new Error("Data verification page failed");
      // eslint-disable-next-line no-await-in-loop -- Validate a page before requesting the next one.
      const result = pageSchema.parse(await response.json());
      if (
        result.target !== target ||
        (!target.startsWith("image_") && !target.startsWith("avatar_") && result.count > 5) ||
        (!result.done && (result.count === 0 || result.cursor === cursor))
      )
        throw new Error("Invalid data verification page");
      counts[target] += result.count;
      if (!Number.isSafeInteger(counts[target])) throw new Error("Invalid data verification count");
      cursor = result.cursor;
      if (result.done) break;
    }
  }, Promise.resolve());
  assertActive();
  if (counts.image_registry !== counts.image_objects)
    throw new Error("Image inventory changed during verification");
  if (counts.avatar_registry !== counts.avatar_objects)
    throw new Error("Avatar inventory changed during verification");
  return {
    status: "verified" as const,
    counts: {
      cv_document: counts.cv_document,
      cv_document_revision: counts.cv_document_revision,
      cv_variant: counts.cv_variant,
      public_cv: counts.public_cv,
    },
    images: counts.image_objects,
    avatars: counts.avatar_objects,
  };
}
