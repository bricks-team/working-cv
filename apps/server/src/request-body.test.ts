import { describe, expect, it, vi } from "vitest";
import { readBoundedBody, RequestBodyTooLargeError } from "./request-body";

function streamedRequest(chunks: Uint8Array[], cancel = vi.fn()) {
  const body = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        const chunk = chunks.shift();
        if (chunk) controller.enqueue(chunk);
        else controller.close();
      },
      cancel,
    },
    { highWaterMark: 0 },
  );
  return new Request("https://api.working.cv", {
    method: "POST",
    body,
    duplex: "half",
  } as RequestInit);
}

describe("bounded request bodies", () => {
  it("cancels at the limit without consuming the rest of an unbounded body", async () => {
    const chunks = [new Uint8Array(3), new Uint8Array(3), new Uint8Array(3)];
    const cancel = vi.fn();
    await expect(readBoundedBody(streamedRequest(chunks, cancel), 5)).rejects.toBeInstanceOf(
      RequestBodyTooLargeError,
    );
    expect(cancel).toHaveBeenCalledOnce();
    expect(chunks).toHaveLength(1);
  });
  it("counts bytes and preserves split UTF-8 characters", async () => {
    const bytes = new TextEncoder().encode("가");
    expect(await readBoundedBody(streamedRequest([bytes.slice(0, 1), bytes.slice(1)]), 3)).toBe(
      "가",
    );
    await expect(readBoundedBody(streamedRequest([bytes]), 2)).rejects.toBeInstanceOf(
      RequestBodyTooLargeError,
    );
  });
});
