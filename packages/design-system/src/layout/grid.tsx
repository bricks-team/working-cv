import type { CSSProperties, ElementType } from "react";
import type { PolymorphicProps } from "../primitives/render";
import { renderElement } from "../primitives/render";
import { dimension, type DimensionToken } from "./dimensions";

interface GridOwnProps {
  align?: CSSProperties["alignItems"];
  columns?: number;
  gap?: DimensionToken;
  inline?: boolean;
  justify?: CSSProperties["justifyItems"];
  rows?: number;
}

interface GridCellOwnProps {
  colSpan?: number;
  rowSpan?: number;
}

export type GridProps<Element extends ElementType = "div"> = PolymorphicProps<
  "div",
  GridOwnProps,
  Element
>;

function GridRoot<Element extends ElementType = "div">({
  align,
  as,
  columns,
  gap,
  inline = false,
  justify,
  rows,
  style,
  ...props
}: GridProps<Element>) {
  return renderElement("div", as, {
    ...props,
    style: {
      display: inline ? "inline-grid" : "grid",
      ...(align && { alignItems: align }),
      ...(columns && { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }),
      ...(gap && { gap: dimension(gap) }),
      ...(justify && { justifyItems: justify }),
      ...(rows && { gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }),
      ...style,
    },
  });
}

export type GridCellProps<Element extends ElementType = "div"> = PolymorphicProps<
  "div",
  GridCellOwnProps,
  Element
>;

function Cell<Element extends ElementType = "div">({
  as,
  colSpan,
  rowSpan,
  style,
  ...props
}: GridCellProps<Element>) {
  return renderElement("div", as, {
    ...props,
    style: {
      ...(colSpan && { gridColumn: `span ${colSpan} / span ${colSpan}` }),
      ...(rowSpan && { gridRow: `span ${rowSpan} / span ${rowSpan}` }),
      ...style,
    },
  });
}

export const Grid = Object.assign(GridRoot, { Cell });
