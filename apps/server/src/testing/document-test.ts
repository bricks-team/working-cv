import type { TestContext } from "vitest";
import { createDocumentTestContext } from "./local-d1";

export async function setupDocumentTest(onTestFinished: TestContext["onTestFinished"]) {
  const fixture = await createDocumentTestContext();
  onTestFinished(() => fixture.sqlite.close());
  return fixture;
}
