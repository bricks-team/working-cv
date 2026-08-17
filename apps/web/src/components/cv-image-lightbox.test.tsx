import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

const carousel = vi.hoisted(() => {
  const api = {
    off: vi.fn(),
    on: vi.fn(),
    scrollNext: vi.fn(),
    scrollPrev: vi.fn(),
    selectedScrollSnap: vi.fn(() => 0),
  };
  return { api, hook: vi.fn(() => [vi.fn(), api]) };
});

vi.mock("embla-carousel-react", () => ({ default: carousel.hook }));
vi.mock("~/paraglide/messages", () => ({
  m: new Proxy({}, { get: (_, key) => () => String(key) }),
}));

import { CvImageLightbox } from "./cv-image-lightbox";

const images = [
  { height: 900, id: "00000000-0000-4000-8000-000000000001", width: 1600 },
  { height: 900, id: "00000000-0000-4000-8000-000000000002", width: 1600 },
];

beforeEach(() => {
  vi.clearAllMocks();
  carousel.api.selectedScrollSnap.mockReturnValue(0);
});

it("opens full screen and supports arrow keys and desktop navigation", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  render(
    <CvImageLightbox
      images={images}
      imageUrls={["https://example.com/one.webp", "https://example.com/two.webp"]}
      initialIndex={0}
      onClose={onClose}
      title="Acme"
    />,
  );

  const dialog = screen.getByRole("dialog", { name: "Acme" });
  expect(dialog).toHaveClass("inset-0", "h-dvh", "w-screen", "max-w-none", "rounded-none");

  fireEvent.keyDown(dialog, { key: "ArrowLeft" });
  fireEvent.keyDown(dialog, { key: "ArrowRight" });
  expect(carousel.api.scrollPrev).toHaveBeenCalledOnce();
  expect(carousel.api.scrollNext).toHaveBeenCalledOnce();

  await user.click(screen.getByRole("button", { name: "cv_gallery_next" }));
  expect(carousel.api.scrollNext).toHaveBeenCalledTimes(2);
  expect(carousel.hook).toHaveBeenCalledWith(
    expect.objectContaining({ loop: true, startIndex: 0 }),
  );

  const close = screen.getByRole("button", { name: "cv_gallery_close" });
  expect(close.querySelector("button")).toBeNull();
  await user.click(close);
  expect(onClose).toHaveBeenCalledOnce();
});
