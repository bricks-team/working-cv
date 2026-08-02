import { describe, expect, it } from "vitest";
import { parseWebEnv } from "../env-schema";

describe("parseWebEnv", () => {
  it.each([{}, { SERVER_URL: "" }])("uses the local server URL for %j", (input) => {
    expect(parseWebEnv(input)).toEqual({
      SERVER_URL: "http://127.0.0.1:8787",
    });
  });

  it("accepts an HTTP server URL", () => {
    expect(parseWebEnv({ SERVER_URL: "https://api.working.cv" })).toEqual({
      SERVER_URL: "https://api.working.cv",
    });
  });

  it.each(["ftp://api.working.cv", "your-server-url"])("rejects server URL %s", (SERVER_URL) => {
    expect(() => parseWebEnv({ SERVER_URL })).toThrow("SERVER_URL");
  });
});
