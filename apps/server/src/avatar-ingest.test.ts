import { beforeEach, describe, expect, it, vi } from "vitest";
import { ingestRemoteAvatar, isAllowedRemoteAvatarUrl } from "./avatar-ingest";
import { isManagedAvatarUrl } from "./avatar-shared";

const MANAGED_URL = "https://api.working.cv/avatars/user-1?v=00000000-0000-4000-8000-000000000000";
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);

describe("isAllowedRemoteAvatarUrl", () => {
  it.each([
    "https://lh3.googleusercontent.com/a/avatar",
    "https://cdn.discordapp.com/avatars/1/hash.png",
    "https://pbs.twimg.com/profile_images/1/photo.jpg",
    "https://media.licdn.com/dms/image/avatar",
  ])("allows %s", (url) => {
    expect(isAllowedRemoteAvatarUrl(url)).toBe(true);
  });

  it.each([
    "https://evil.example/avatar.png",
    "http://127.0.0.1/avatar.png",
    "file:///tmp/avatar.png",
    "https://googleusercontent.com.evil.example/avatar.png",
  ])("rejects %s", (url) => {
    expect(isAllowedRemoteAvatarUrl(url)).toBe(false);
  });
});

describe("isManagedAvatarUrl", () => {
  it("accepts avatars hosted by the auth origin", () => {
    expect(isManagedAvatarUrl(MANAGED_URL, "https://api.working.cv")).toBe(true);
  });

  it("rejects foreign or malformed avatar URLs", () => {
    expect(
      isManagedAvatarUrl("https://lh3.googleusercontent.com/a/avatar", "https://api.working.cv"),
    ).toBe(false);
    expect(
      isManagedAvatarUrl("https://api.working.cv/api/avatars/user-1", "https://api.working.cv"),
    ).toBe(false);
    expect(isManagedAvatarUrl("not-a-url", "https://api.working.cv")).toBe(false);
  });
});

describe("ingestRemoteAvatar", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(crypto, "randomUUID").mockReturnValue("00000000-0000-4000-8000-000000000000");
  });

  it("stores an allowlisted provider image in R2 and returns the managed URL", async () => {
    const storeAvatar = vi
      .fn<(body: Uint8Array<ArrayBuffer>, contentType: string) => Promise<string | null>>()
      .mockResolvedValue(MANAGED_URL);
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(PNG_BYTES, {
        headers: { "content-type": "image/png" },
        status: 200,
      }),
    );

    await expect(
      ingestRemoteAvatar({
        authOrigin: "https://api.working.cv",
        storeAvatar,
        fetch: fetchImpl,
        imageUrl: "https://lh3.googleusercontent.com/a/oauth-avatar",
      }),
    ).resolves.toBe("https://api.working.cv/avatars/user-1?v=00000000-0000-4000-8000-000000000000");

    expect(fetchImpl).toHaveBeenCalledWith("https://lh3.googleusercontent.com/a/oauth-avatar", {
      headers: { accept: "image/jpeg,image/png,image/webp,image/*;q=0.8" },
      redirect: "follow",
    });
    expect(storeAvatar).toHaveBeenCalledWith(PNG_BYTES, "image/png");
  });

  it("skips managed and disallowed URLs without fetching", async () => {
    const storeAvatar =
      vi.fn<(body: Uint8Array<ArrayBuffer>, contentType: string) => Promise<string | null>>();
    const fetchImpl = vi.fn();

    await expect(
      ingestRemoteAvatar({
        authOrigin: "https://api.working.cv",
        storeAvatar,
        fetch: fetchImpl,
        imageUrl: MANAGED_URL,
      }),
    ).resolves.toBeNull();
    await expect(
      ingestRemoteAvatar({
        authOrigin: "https://api.working.cv",
        storeAvatar,
        fetch: fetchImpl,
        imageUrl: "https://evil.example/avatar.png",
      }),
    ).resolves.toBeNull();

    expect(fetchImpl).not.toHaveBeenCalled();
    expect(storeAvatar).not.toHaveBeenCalled();
  });

  it("rejects responses that are not verified images", async () => {
    const storeAvatar =
      vi.fn<(body: Uint8Array<ArrayBuffer>, contentType: string) => Promise<string | null>>();
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response("<html></html>", {
        headers: { "content-type": "text/html" },
        status: 200,
      }),
    );

    await expect(
      ingestRemoteAvatar({
        authOrigin: "https://api.working.cv",
        storeAvatar,
        fetch: fetchImpl,
        imageUrl: "https://lh3.googleusercontent.com/a/oauth-avatar",
      }),
    ).resolves.toBeNull();
    expect(storeAvatar).not.toHaveBeenCalled();
  });
});

it("bounds provider bodies with absent or understated content length before storage", async () => {
  const cancel = vi.fn<() => void>();
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      controller.enqueue(new Uint8Array(256 * 1024));
    },
    cancel,
  });
  const storeAvatar =
    vi.fn<(body: Uint8Array<ArrayBuffer>, contentType: string) => Promise<string | null>>();
  const fetchImpl = vi
    .fn<typeof fetch>()
    .mockResolvedValue(
      new Response(stream, { headers: { "content-type": "image/png", "content-length": "1" } }),
    );
  expect(
    await ingestRemoteAvatar({
      authOrigin: "https://api.working.cv",
      imageUrl: "https://lh3.googleusercontent.com/image",
      fetch: fetchImpl,
      storeAvatar,
    }),
  ).toBeNull();
  expect(cancel).toHaveBeenCalledOnce();
  expect(storeAvatar).not.toHaveBeenCalled();
});
