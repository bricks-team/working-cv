import { vi } from "vitest";
import type { CvImageLifecycle, CvImageRecord } from "../cv-image-lifecycle";

export function createTestCvImage(userId: string, imageId: string): CvImageRecord {
  return {
    userId,
    imageId,
    objectKey: `cv-images/${userId}/${imageId}.operation.webp`,
    state: "ready",
    operationId: "operation",
    updatedAt: new Date(0),
    deleteRequestedAt: null,
  };
}

export function createTestCvImageLifecycle() {
  return {
    reserveUpload: vi
      .fn<CvImageLifecycle["reserveUpload"]>()
      .mockImplementation(async (userId, imageId) => ({
        ...createTestCvImage(userId, imageId),
        state: "uploading",
      })),
    completeUpload: vi.fn<CvImageLifecycle["completeUpload"]>().mockResolvedValue(true),
    abandonUpload: vi.fn<CvImageLifecycle["abandonUpload"]>().mockResolvedValue(undefined),
    remove: vi.fn<CvImageLifecycle["remove"]>().mockResolvedValue(204),
    resume: vi.fn<CvImageLifecycle["resume"]>().mockResolvedValue(undefined),
  };
}
