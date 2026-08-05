// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Avatar } from "./index";

describe("Avatar", () => {
  it("supports a token-backed compact size", () => {
    const { container } = render(
      <Avatar size="28">
        <Avatar.Fallback>HL</Avatar.Fallback>
      </Avatar>,
    );

    expect(container.firstElementChild).toHaveStyle({
      height: "var(--dimension-7)",
      width: "var(--dimension-7)",
    });
  });

  it("hides fallback text when a meaningful image alt is present", () => {
    render(
      <Avatar>
        <Avatar.Image alt="Hak Lee" src="/avatar.png" />
        <Avatar.Fallback>HL</Avatar.Fallback>
      </Avatar>,
    );

    const image = screen.getByRole("img", { name: "Hak Lee" });
    fireEvent.load(image);

    expect(image).toBeInTheDocument();
    expect(screen.getByText("HL")).toHaveAttribute("aria-hidden", "true");
  });

  it("keeps fallback content visible while the image is loading", () => {
    render(
      <Avatar>
        <Avatar.Image alt="Hak Lee" src="/avatar.png" />
        <Avatar.Fallback>HL</Avatar.Fallback>
      </Avatar>,
    );

    expect(screen.getByText("HL")).toBeVisible();
    expect(screen.getByText("HL")).toHaveAttribute("aria-hidden", "true");
  });

  it("does not let consumers expose fallback text beside a meaningful image", () => {
    render(
      <Avatar>
        <Avatar.Image alt="Hak Lee" src="/avatar.png" />
        <Avatar.Fallback aria-hidden={false}>HL</Avatar.Fallback>
      </Avatar>,
    );

    expect(screen.getByText("HL")).toHaveAttribute("aria-hidden", "true");
  });

  it("uses fallback text as the accessible name without an image", () => {
    render(
      <Avatar>
        <Avatar.Fallback>HL</Avatar.Fallback>
      </Avatar>,
    );

    expect(screen.getByText("HL")).not.toHaveAttribute("aria-hidden");
  });

  it("reveals the fallback when the image fails to load", () => {
    render(
      <Avatar>
        <Avatar.Image alt="Hak Lee" src="/avatar.png" />
        <Avatar.Fallback>HL</Avatar.Fallback>
      </Avatar>,
    );

    const image = screen.getByRole("img", { name: "Hak Lee" });
    fireEvent.error(image);

    expect(image).toHaveClass("hidden");
    expect(screen.getByText("HL")).not.toHaveAttribute("aria-hidden");
  });
});
