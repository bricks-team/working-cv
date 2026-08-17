import { expect, test } from "@playwright/test";

const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

test("opens a full-screen preview from a dashboard gallery card", async ({ page }) => {
  await page.goto("/dashboard?section=projects");
  const addProject = page.getByRole("button", { name: "Add project", exact: true });
  await expect(addProject).toBeVisible({ timeout: 20_000 });
  await addProject.click();

  const editor = page.getByRole("dialog", { name: "Add project" });
  await editor.locator("[data-cv-gallery-input]").setInputFiles({
    buffer: Buffer.from(PNG_BASE64, "base64"),
    mimeType: "image/png",
    name: "preview.png",
  });

  const card = editor.locator("[data-cv-gallery-card]");
  await expect(card).toBeVisible();
  await expect(card).toHaveCSS("border-top-width", "1px");
  await expect(card).not.toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  await expect(editor.getByRole("button", { name: "Remove image 1" })).toHaveCSS(
    "border-top-color",
    "rgba(0, 0, 0, 0)",
  );

  await card.locator("[data-cv-gallery-open]").click();
  const preview = page.getByRole("dialog", { name: "Image gallery" });
  await expect(preview).toBeVisible();
  await expect(preview).toHaveCSS("width", "1280px");
  await expect(preview).toHaveCSS("height", "720px");

  await preview.getByRole("button", { name: "Close image gallery" }).click();
  await expect(editor).toBeVisible();
});
