import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it, vi } from "vitest";
import { MainContent, Route } from "./__root";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => () => String(key),
    },
  ),
}));

describe("MainContent", () => {
  it("keeps the skip link and main landmark around fallback content", () => {
    render(
      <MainContent>
        <h1>Fallback content</h1>
      </MainContent>,
    );

    expect(screen.getByRole("link", { name: "accessibility_skip_to_content" })).toHaveAttribute(
      "href",
      "#main-content",
    );
    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("heading", { level: 1, name: "Fallback content" }),
    );
  });
});

describe("route error recovery", () => {
  it.each(["root", "child"])(
    "recovers a %s render error through the actual router",
    async (location) => {
      vi.spyOn(window, "scrollTo").mockImplementation(() => {});
      vi.spyOn(console, "error").mockImplementation(() => {});
      vi.spyOn(console, "warn").mockImplementation(() => {});
      let failing = true;
      function Content() {
        if (failing) throw new Error("Rendering is temporarily unavailable");
        return <h1>Recovered content</h1>;
      }
      const root = createRootRoute({
        component: location === "root" ? Content : Outlet,
        errorComponent: Route.options.errorComponent,
      });
      const child = createRoute({ getParentRoute: () => root, path: "/", component: Content });
      const router = createRouter({
        routeTree: root.addChildren([child]),
        history: createMemoryHistory({ initialEntries: ["/"] }),
      });
      const user = userEvent.setup();
      render(<RouterProvider router={router} />);
      await screen.findByRole("alert");
      failing = false;
      await user.click(screen.getByRole("button", { name: "error_try_again" }));
      expect(await screen.findByRole("heading", { name: "Recovered content" })).toBeVisible();
    },
  );
});
