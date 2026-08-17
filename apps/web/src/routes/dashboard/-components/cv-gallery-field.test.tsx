import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  removeCvImage: vi.fn().mockResolvedValue(undefined),
  uploadCvImage: vi.fn().mockResolvedValue("00000000-0000-4000-8000-000000000002"),
}));

vi.mock("~/lib/browser-api/client", () => ({
  cvImageUrl: (id: string) => `https://api.test/api/cv-images/${id}`,
  removeCvImage: api.removeCvImage,
  uploadCvImage: api.uploadCvImage,
}));

vi.mock("./cv-gallery-image", () => ({
  processCvGalleryImage: async (file: File) => ({
    file: new File([file], "optimized.webp", { type: "image/webp" }),
    height: 900,
    width: 1600,
  }),
}));

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy({}, { get: (_, key) => () => String(key) }),
}));

vi.mock("~/components/cv-image-lightbox", () => ({
  CvImageLightbox: ({ imageUrls, title }: { imageUrls: readonly string[]; title: string }) => (
    <div aria-label={title} data-image-urls={imageUrls.join(",")} role="dialog" />
  ),
}));

import { CvGalleryField, useCvGalleryImages } from "./cv-gallery-field";

function Harness({ onSave }: { readonly onSave: (images: unknown[]) => Promise<boolean> }) {
  const gallery = useCvGalleryImages([
    { height: 800, id: "00000000-0000-4000-8000-000000000001", width: 1200 },
  ]);
  return (
    <>
      <CvGalleryField {...gallery} />
      <button onClick={() => void gallery.persist(onSave)} type="button">
        Save
      </button>
    </>
  );
}

it("uploads new images and removes replaced assets only after save succeeds", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(true);
  const { container } = render(<Harness onSave={onSave} />);

  await user.click(await screen.findByRole("button", { name: "cv_gallery_remove" }));
  const input = container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("Gallery input is missing");
  await user.upload(input, new File(["image"], "screen.png", { type: "image/png" }));
  await waitFor(() => expect(container.querySelectorAll("img")).toHaveLength(1));
  await user.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() =>
    expect(onSave).toHaveBeenCalledWith([
      { height: 900, id: "00000000-0000-4000-8000-000000000002", width: 1600 },
    ]),
  );
  expect(api.removeCvImage).toHaveBeenCalledWith("00000000-0000-4000-8000-000000000001");
});

it("opens a dashboard image preview from a gallery card", async () => {
  const user = userEvent.setup();
  render(<Harness onSave={vi.fn().mockResolvedValue(true)} />);

  await user.click(await screen.findByRole("button", { name: "cv_gallery_open" }));

  expect(await screen.findByRole("dialog", { name: "cv_gallery_label" })).toHaveAttribute(
    "data-image-urls",
    "https://api.test/api/cv-images/00000000-0000-4000-8000-000000000001",
  );
});
