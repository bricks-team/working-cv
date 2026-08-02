export type DimensionToken =
  | "x0.5"
  | "x1"
  | "x1.5"
  | "x2"
  | "x2.5"
  | "x3"
  | "x3.5"
  | "x4"
  | "x4.5"
  | "x5"
  | "x6"
  | "x7"
  | "x8"
  | "x9"
  | "x10"
  | "x12"
  | "x13"
  | "x14"
  | "x16";

export function dimension(token: DimensionToken) {
  return `var(--dimension-${token.slice(1).replace(".", "-")})`;
}
