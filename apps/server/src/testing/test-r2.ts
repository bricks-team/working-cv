import { vi } from "vitest";

export function createTestR2() {
  return {
    get: vi.fn<R2Bucket["get"]>().mockResolvedValue(null),
    head: vi.fn<R2Bucket["head"]>().mockResolvedValue(null),
    put: vi.fn<R2Bucket["put"]>().mockResolvedValue({
      key: "created",
      version: "1",
      size: 0,
      etag: "etag",
      httpEtag: '"etag"',
      checksums: { toJSON: () => ({}) },
      uploaded: new Date(0),
      storageClass: "Standard",
      writeHttpMetadata: () => undefined,
    }),
    delete: vi.fn<R2Bucket["delete"]>().mockResolvedValue(undefined),
    list: vi
      .fn<R2Bucket["list"]>()
      .mockResolvedValue({ objects: [], truncated: false, delimitedPrefixes: [] }),
    createMultipartUpload: vi.fn<R2Bucket["createMultipartUpload"]>(),
    resumeMultipartUpload: vi.fn<R2Bucket["resumeMultipartUpload"]>(),
  } satisfies R2Bucket;
}
