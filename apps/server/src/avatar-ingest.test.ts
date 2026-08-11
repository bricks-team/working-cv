import { beforeEach, describe, expect, it, vi } from "vitest";
import { ingestRemoteAvatar, isAllowedRemoteAvatarUrl } from "./avatar-ingest";
import { isManagedAvatarUrl } from "./avatar-shared";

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
    expect(
      isManagedAvatarUrl("https://api.working.cv/avatars/user-1?v=1", "https://api.working.cv"),
    ).toBe(true);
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
    const bucket = { put: vi.fn().mockResolvedValue({}) };
    const updateAvatarUrl = vi.fn().mockResolvedValue(undefined);
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(PNG_BYTES, {
        headers: { "content-type": "image/png" },
        status: 200,
      }),
    );

    await expect(
      ingestRemoteAvatar({
        authOrigin: "https://api.working.cv",
        bucket,
        fetch: fetchImpl,
        imageUrl: "https://lh3.googleusercontent.com/a/oauth-avatar",
        updateAvatarUrl,
        userId: "user-1",
      }),
    ).resolves.toBe("https://api.working.cv/avatars/user-1?v=00000000-0000-4000-8000-000000000000");

    expect(fetchImpl).toHaveBeenCalledWith("https://lh3.googleusercontent.com/a/oauth-avatar", {
      headers: { accept: "image/jpeg,image/png,image/webp,image/*;q=0.8" },
      redirect: "follow",
    });
    expect(bucket.put).toHaveBeenCalledWith(
      "avatars/user-1",
      expect.any(ArrayBuffer),
      expect.objectContaining({
        httpMetadata: { cacheControl: expect.any(String), contentType: "image/png" },
      }),
    );
    expect(updateAvatarUrl).toHaveBeenCalledWith(
      "user-1",
      "https://api.working.cv/avatars/user-1?v=00000000-0000-4000-8000-000000000000",
    );
  });

  it("skips managed and disallowed URLs without fetching", async () => {
    const bucket = { put: vi.fn() };
    const fetchImpl = vi.fn();

    await expect(
      ingestRemoteAvatar({
        authOrigin: "https://api.working.cv",
        bucket,
        fetch: fetchImpl,
        imageUrl: "https://api.working.cv/avatars/user-1?v=1",
        userId: "user-1",
      }),
    ).resolves.toBeNull();
    await expect(
      ingestRemoteAvatar({
        authOrigin: "https://api.working.cv",
        bucket,
        fetch: fetchImpl,
        imageUrl: "https://evil.example/avatar.png",
        userId: "user-1",
      }),
    ).resolves.toBeNull();

    expect(fetchImpl).not.toHaveBeenCalled();
    expect(bucket.put).not.toHaveBeenCalled();
  });

  it("rejects responses that are not verified images", async () => {
    const bucket = { put: vi.fn() };
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response("<html></html>", {
        headers: { "content-type": "text/html" },
        status: 200,
      }),
    );

    await expect(
      ingestRemoteAvatar({
        authOrigin: "https://api.working.cv",
        bucket,
        fetch: fetchImpl,
        imageUrl: "https://lh3.googleusercontent.com/a/oauth-avatar",
        userId: "user-1",
      }),
    ).resolves.toBeNull();
    expect(bucket.put).not.toHaveBeenCalled();
  });
});
