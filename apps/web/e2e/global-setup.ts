import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { FullConfig } from "@playwright/test";
import { makeSignature } from "better-auth/crypto";

const secret = "working-cv-e2e-secret-with-32-characters";
const token = "working-cv-e2e-session";

export default async function globalSetup(config: FullConfig) {
  const repositoryRoot = resolve(import.meta.dirname, "../../..");
  const storageState = resolve(repositoryRoot, ".e2e/storage-state.json");

  const signature = await makeSignature(token, secret);
  const baseURL = config.projects[0]?.use.baseURL;
  if (typeof baseURL !== "string") {
    throw new Error("Playwright baseURL is required");
  }

  mkdirSync(resolve(repositoryRoot, ".e2e"), { recursive: true });
  writeFileSync(
    storageState,
    JSON.stringify({
      cookies: [
        {
          name: "better-auth.session_token",
          value: `${token}.${signature}`,
          domain: "localhost",
          path: "/",
          expires: 4_102_444_800,
          httpOnly: true,
          secure: false,
          sameSite: "Lax",
        },
      ],
      origins: [{ origin: baseURL, localStorage: [] }],
    }),
  );
}
