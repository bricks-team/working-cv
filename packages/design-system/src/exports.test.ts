import * as designSystem from "./index";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("design-system public entry point", () => {
  it("exports every public component family and layout primitive", () => {
    for (const name of [
      "Accordion",
      "Avatar",
      "Badge",
      "Button",
      "Callout",
      "Checkbox",
      "Chip",
      "ChipTab",
      "DatePicker",
      "Dialog",
      "EmptyState",
      "Field",
      "Menu",
      "Popover",
      "RadioGroup",
      "Select",
      "SideNavigation",
      "Skeleton",
      "Spinner",
      "Switch",
      "TextField",
      "Tooltip",
      "Box",
      "Divider",
      "Flex",
      "Grid",
      "HStack",
      "Spacer",
      "Stack",
      "Text",
      "VStack",
      "cn",
    ]) {
      expect(designSystem).toHaveProperty(name);
    }
  });

  it("declares a stable CSS package export", () => {
    const packageJson = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    ) as { exports: Record<string, string> };

    expect(packageJson.exports["./tokens.css"]).toBe("./tokens.css");
  });
});
