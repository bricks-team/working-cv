import { describe, expect, it } from "vitest";
import { parseWebEnv } from "./env-schema";

describe("parseWebEnv", () => {
  it.each([{}, { VITE_SERVER_URL: "" }, { SERVER_URL: "https://api.working.cv" }])(
    "rejects a missing server URL for %j",
    (input) => {
      expect(() => parseWebEnv(input)).toThrow("VITE_SERVER_URL");
    },
  );

  it.each(["http://localhost:8787", "https://api.working.cv"])("accepts %s", (VITE_SERVER_URL) => {
    expect(parseWebEnv({ VITE_SERVER_URL })).toEqual({ VITE_SERVER_URL });
  });

  it.each(["ftp://api.working.cv", "your-server-url", "https://"])(
    "rejects server URL %s",
    (VITE_SERVER_URL) => {
      expect(() => parseWebEnv({ VITE_SERVER_URL })).toThrow("VITE_SERVER_URL");
    },
  );
});
