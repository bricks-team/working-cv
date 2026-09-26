import { vi } from "vitest";

export function createTestKv(value: string | Error | null = null) {
  const get = vi.fn<(key: string) => Promise<string | null>>();
  if (value instanceof Error) get.mockRejectedValue(value);
  else get.mockResolvedValue(value);
  const list = vi
    .fn<(options?: KVNamespaceListOptions) => Promise<KVNamespaceListResult<never>>>()
    .mockResolvedValue({ keys: [], list_complete: true, cacheStatus: null });
  const getWithMetadata = vi
    .fn<(key: string) => Promise<KVNamespaceGetWithMetadataResult<string, never>>>()
    .mockResolvedValue({
      value: value instanceof Error ? null : value,
      metadata: null,
      cacheStatus: null,
    });
  return {
    get: get as typeof get & KVNamespace["get"],
    put: vi
      .fn<(key: string, value: string, options?: KVNamespacePutOptions) => Promise<void>>()
      .mockResolvedValue(undefined),
    delete: vi.fn<KVNamespace["delete"]>().mockResolvedValue(undefined),
    list,
    getWithMetadata: getWithMetadata as typeof getWithMetadata & KVNamespace["getWithMetadata"],
  } satisfies KVNamespace;
}
