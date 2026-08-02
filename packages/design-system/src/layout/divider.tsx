import type { ElementType } from "react";
import type { PolymorphicProps } from "../primitives/render";
import { renderElement } from "../primitives/render";

interface DividerOwnProps {
  orientation?: "horizontal" | "vertical";
}

export type DividerProps<Element extends ElementType = "hr"> = PolymorphicProps<
  "hr",
  DividerOwnProps,
  Element
>;

export function Divider<Element extends ElementType = "hr">({
  as,
  orientation = "horizontal",
  style,
  ...props
}: DividerProps<Element>) {
  return renderElement("hr", as, {
    "aria-orientation": orientation,
    role: as === "hr" ? undefined : "separator",
    ...props,
    style: {
      border: 0,
      backgroundColor: "var(--stroke-neutral)",
      flexShrink: 0,
      ...(orientation === "horizontal"
        ? { height: "var(--dimension-0-5)", width: "100%" }
        : { alignSelf: "stretch", width: "var(--dimension-0-5)" }),
      ...style,
    },
  });
}
