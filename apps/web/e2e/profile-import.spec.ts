import { expect, test } from "./fixtures";
import { strToU8, zipSync } from "fflate";

test("selects public GitHub repositories in settings on desktop and mobile", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));

  await page.route("https://api.github.com/users/octocat/repos**", (route) =>
    route.fulfill({
      body: JSON.stringify([
        {
          description: "A public project",
          created_at: "2024-02-01T00:00:00Z",
          fork: false,
          html_url: "https://github.com/octocat/hello-world",
          language: "TypeScript",
          name: "hello-world",
          pushed_at: "2026-08-01T00:00:00Z",
          topics: ["resume"],
        },
      ]),
      contentType: "application/json",
      status: 200,
    }),
  );

  await page.goto("/dashboard?section=settings");
  await expect(page.locator("[data-dashboard-ready]")).toBeVisible();
  await expect(page.locator("[data-dashboard-skeleton-layer]")).toHaveCount(0);
  const paragraphs = ["Experience", "Acme", "Engineer", "2024-01 - Present"]
    .map((value) => `<w:p><w:r><w:t>${value}</w:t></w:r></w:p>`)
    .join("");
  const docx = zipSync({
    "word/document.xml": strToU8(
      `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs}</w:body></w:document>`,
    ),
  });
  const resumeFileInput = page.locator("[data-resume-file-input]");
  await expect(resumeFileInput).toHaveAttribute("aria-hidden", "true");
  await expect(resumeFileInput).toHaveAttribute("tabindex", "-1");
  await resumeFileInput.setInputFiles({
    buffer: Buffer.from(docx),
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    name: "resume.docx",
  });
  const resumeDialog = page.getByRole("dialog", { name: "Review resume items" });
  await expect(resumeDialog).toContainText("Acme");
  await resumeDialog.getByRole("button", { name: "Close resume review" }).click();

  await page.getByRole("button", { name: "Find repositories" }).click();
  const dialog = page.getByRole("dialog", { name: "Choose GitHub repositories" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("textbox", { name: "GitHub username or profile URL" }).fill("octocat");
  await dialog.getByRole("button", { name: "Find" }).click();
  await expect(dialog.getByText("hello-world")).toBeVisible();

  await page.setViewportSize({ height: 844, width: 390 });
  await expect(dialog.getByRole("button", { name: "Import selected" })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});
