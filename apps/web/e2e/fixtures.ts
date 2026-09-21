import { createHash } from "node:crypto";
import { test as base } from "@playwright/test";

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
