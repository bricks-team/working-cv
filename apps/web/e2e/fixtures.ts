import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { test as base } from "@playwright/test";
import { makeSignature } from "better-auth/crypto";

export { expect, type APIRequestContext, type Page } from "@playwright/test";

export const test = base.extend({
  extraHTTPHeaders: async ({ extraHTTPHeaders }, use, testInfo) => {
    const suffix = createHash("sha256")
      .update(testInfo.testId)
      .digest("hex")
      .slice(0, 16)
      .match(/.{4}/g)
      ?.join(":");
    /** Local cases must not consume one shared IP rate-limit bucket. */
    await use({ ...extraHTTPHeaders, "cf-connecting-ip": `2001:db8::${suffix}` });
  },
});

const executeFile = promisify(execFile);
const repositoryRoot = resolve(import.meta.dirname, "../../..");

async function executeLocalSql(sql: string) {
  await executeFile(
    "yarn",
    [
      "wrangler",
      "d1",
      "execute",
      "working-cv-db",
      "--local",
      "--persist-to",
      resolve(repositoryRoot, process.env.E2E_PERSIST_TO ?? ".e2e/d1"),
      "--command",
      sql,
    ],
    { cwd: resolve(repositoryRoot, "apps/server") },
  );
}

export const isolatedTest = test.extend<{
  accountHasUsername: boolean;
  accountHasConsent: boolean;
}>({
  accountHasUsername: [true, { option: true }],
  accountHasConsent: [true, { option: true }],
  storageState: async ({ accountHasUsername, accountHasConsent, baseURL }, use) => {
    if (!baseURL || new URL(baseURL).hostname !== "localhost")
      throw new Error("Isolated accounts require the local E2E server");
    const id = `e2e-${randomUUID()}`;
    const username = accountHasUsername ? `'${id.slice(0, 20)}'` : "NULL";
    const token = randomUUID();
    await executeLocalSql(
      `INSERT INTO user (id, name, email, email_verified, username)
       VALUES ('${id}', 'Career Test', '${id}@example.com', 1, ${username});
       ${accountHasConsent ? `INSERT INTO legal_acceptance (id, user_id, terms_version, privacy_version, accepted_at, locale, age_14_confirmed) VALUES ('${id}', '${id}', '2026-08-23', '2026-09-26', 1700000000, 'en', 1);` : ""}
       INSERT INTO session (id, expires_at, token, user_id)
       VALUES ('${id}', 4102444800, '${token}', '${id}');`,
    );
    try {
      const signature = await makeSignature(token, "working-cv-e2e-secret-with-32-characters");
      await use({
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
        origins: [],
      });
    } finally {
      await executeLocalSql(`DELETE FROM user WHERE id = '${id}';`);
    }
  },
});
