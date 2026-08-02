import type { ComponentPropsWithRef } from "react";
import type {
  BoxProps,
  DimensionToken,
  DividerProps,
  FlexProps,
  GridCellProps,
  GridProps,
  HStackProps,
  SpacerProps,
  StackProps,
  TextProps,
  VStackProps,
} from "./index";

type Expect<Value extends true> = Value;
type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends <Value>() => Value extends Right ? 1 : 2
    ? true
    : false;
type HasKey<Props, Key extends PropertyKey> = Key extends keyof Props ? true : false;
type IsAssignable<From, To> = [From] extends [To] ? true : false;
type Not<Value extends boolean> = Value extends true ? false : true;
type RefOf<Props extends { ref?: unknown }> = Props["ref"];

type AnchorRef = ComponentPropsWithRef<"a">["ref"];
type ButtonRef = ComponentPropsWithRef<"button">["ref"];

type DefaultBoxRef = Expect<Equal<RefOf<BoxProps>, ComponentPropsWithRef<"div">["ref"]>>;
type BoxHasAnchorHref = Expect<HasKey<BoxProps<"a">, "href">>;
type BoxRejectsAnchorDisabled = Expect<Not<HasKey<BoxProps<"a">, "disabled">>>;
type BoxHasAnchorRef = Expect<Equal<RefOf<BoxProps<"a">>, AnchorRef>>;
type BoxRejectsButtonRef = Expect<Not<IsAssignable<ButtonRef, RefOf<BoxProps<"a">>>>>;

type DefaultFlexRef = Expect<Equal<RefOf<FlexProps>, ComponentPropsWithRef<"div">["ref"]>>;
type FlexHasAnchorHref = Expect<HasKey<FlexProps<"a">, "href">>;
type FlexRejectsAnchorDisabled = Expect<Not<HasKey<FlexProps<"a">, "disabled">>>;
type FlexHasAnchorRef = Expect<Equal<RefOf<FlexProps<"a">>, AnchorRef>>;
type FlexRejectsButtonRef = Expect<Not<IsAssignable<ButtonRef, RefOf<FlexProps<"a">>>>>;

type DefaultGridRef = Expect<Equal<RefOf<GridProps>, ComponentPropsWithRef<"div">["ref"]>>;
type GridHasAnchorHref = Expect<HasKey<GridProps<"a">, "href">>;
type GridRejectsAnchorDisabled = Expect<Not<HasKey<GridProps<"a">, "disabled">>>;
type GridHasAnchorRef = Expect<Equal<RefOf<GridProps<"a">>, AnchorRef>>;
type GridRejectsButtonRef = Expect<Not<IsAssignable<ButtonRef, RefOf<GridProps<"a">>>>>;

type DefaultGridCellRef = Expect<Equal<RefOf<GridCellProps>, ComponentPropsWithRef<"div">["ref"]>>;
type GridCellHasAnchorHref = Expect<HasKey<GridCellProps<"a">, "href">>;
type GridCellRejectsAnchorDisabled = Expect<Not<HasKey<GridCellProps<"a">, "disabled">>>;
type GridCellHasAnchorRef = Expect<Equal<RefOf<GridCellProps<"a">>, AnchorRef>>;
type GridCellRejectsButtonRef = Expect<Not<IsAssignable<ButtonRef, RefOf<GridCellProps<"a">>>>>;

type DefaultStackRef = Expect<Equal<RefOf<StackProps>, ComponentPropsWithRef<"div">["ref"]>>;
type StackHasAnchorHref = Expect<HasKey<StackProps<"a">, "href">>;
type StackRejectsAnchorDisabled = Expect<Not<HasKey<StackProps<"a">, "disabled">>>;
type StackHasAnchorRef = Expect<Equal<RefOf<StackProps<"a">>, AnchorRef>>;
type StackRejectsButtonRef = Expect<Not<IsAssignable<ButtonRef, RefOf<StackProps<"a">>>>>;

type DefaultHStackRef = Expect<Equal<RefOf<HStackProps>, ComponentPropsWithRef<"div">["ref"]>>;
type HStackHasAnchorHref = Expect<HasKey<HStackProps<"a">, "href">>;
type HStackRejectsAnchorDisabled = Expect<Not<HasKey<HStackProps<"a">, "disabled">>>;
type HStackHasAnchorRef = Expect<Equal<RefOf<HStackProps<"a">>, AnchorRef>>;
type HStackRejectsButtonRef = Expect<Not<IsAssignable<ButtonRef, RefOf<HStackProps<"a">>>>>;

type DefaultVStackRef = Expect<Equal<RefOf<VStackProps>, ComponentPropsWithRef<"div">["ref"]>>;
type VStackHasAnchorHref = Expect<HasKey<VStackProps<"a">, "href">>;
type VStackRejectsAnchorDisabled = Expect<Not<HasKey<VStackProps<"a">, "disabled">>>;
type VStackHasAnchorRef = Expect<Equal<RefOf<VStackProps<"a">>, AnchorRef>>;
type VStackRejectsButtonRef = Expect<Not<IsAssignable<ButtonRef, RefOf<VStackProps<"a">>>>>;

type DefaultSpacerRef = Expect<Equal<RefOf<SpacerProps>, ComponentPropsWithRef<"div">["ref"]>>;
type SpacerHasAnchorHref = Expect<HasKey<SpacerProps<"a">, "href">>;
type SpacerRejectsAnchorDisabled = Expect<Not<HasKey<SpacerProps<"a">, "disabled">>>;
type SpacerHasAnchorRef = Expect<Equal<RefOf<SpacerProps<"a">>, AnchorRef>>;
type SpacerRejectsButtonRef = Expect<Not<IsAssignable<ButtonRef, RefOf<SpacerProps<"a">>>>>;

type DefaultDividerRef = Expect<Equal<RefOf<DividerProps>, ComponentPropsWithRef<"hr">["ref"]>>;
type DividerHasAnchorHref = Expect<HasKey<DividerProps<"a">, "href">>;
type DividerRejectsAnchorDisabled = Expect<Not<HasKey<DividerProps<"a">, "disabled">>>;
type DividerHasAnchorRef = Expect<Equal<RefOf<DividerProps<"a">>, AnchorRef>>;
type DividerRejectsButtonRef = Expect<Not<IsAssignable<ButtonRef, RefOf<DividerProps<"a">>>>>;

type DefaultTextRef = Expect<Equal<RefOf<TextProps>, ComponentPropsWithRef<"span">["ref"]>>;
type TextHasAnchorHref = Expect<HasKey<TextProps<"a">, "href">>;
type TextRejectsAnchorDisabled = Expect<Not<HasKey<TextProps<"a">, "disabled">>>;
type TextHasAnchorRef = Expect<Equal<RefOf<TextProps<"a">>, AnchorRef>>;
type TextRejectsButtonRef = Expect<Not<IsAssignable<ButtonRef, RefOf<TextProps<"a">>>>>;

type AcceptsDeclaredDimension = Expect<IsAssignable<"x2", DimensionToken>>;
type RejectsUndeclaredDimension = Expect<Not<IsAssignable<"x11", DimensionToken>>>;
type FlexGapUsesDimension = Expect<Equal<FlexProps["gap"], DimensionToken | undefined>>;
type SpacerSizeUsesDimension = Expect<Equal<SpacerProps["size"], DimensionToken>>;

export type LayoutTypeContracts = [
  DefaultBoxRef,
  BoxHasAnchorHref,
  BoxRejectsAnchorDisabled,
  BoxHasAnchorRef,
  BoxRejectsButtonRef,
  DefaultFlexRef,
  FlexHasAnchorHref,
  FlexRejectsAnchorDisabled,
  FlexHasAnchorRef,
  FlexRejectsButtonRef,
  DefaultGridRef,
  GridHasAnchorHref,
  GridRejectsAnchorDisabled,
  GridHasAnchorRef,
  GridRejectsButtonRef,
  DefaultGridCellRef,
  GridCellHasAnchorHref,
  GridCellRejectsAnchorDisabled,
  GridCellHasAnchorRef,
  GridCellRejectsButtonRef,
  DefaultStackRef,
  StackHasAnchorHref,
  StackRejectsAnchorDisabled,
  StackHasAnchorRef,
  StackRejectsButtonRef,
  DefaultHStackRef,
  HStackHasAnchorHref,
  HStackRejectsAnchorDisabled,
  HStackHasAnchorRef,
  HStackRejectsButtonRef,
  DefaultVStackRef,
  VStackHasAnchorHref,
  VStackRejectsAnchorDisabled,
  VStackHasAnchorRef,
  VStackRejectsButtonRef,
  DefaultSpacerRef,
  SpacerHasAnchorHref,
  SpacerRejectsAnchorDisabled,
  SpacerHasAnchorRef,
  SpacerRejectsButtonRef,
  DefaultDividerRef,
  DividerHasAnchorHref,
  DividerRejectsAnchorDisabled,
  DividerHasAnchorRef,
  DividerRejectsButtonRef,
  DefaultTextRef,
  TextHasAnchorHref,
  TextRejectsAnchorDisabled,
  TextHasAnchorRef,
  TextRejectsButtonRef,
  AcceptsDeclaredDimension,
  RejectsUndeclaredDimension,
  FlexGapUsesDimension,
  SpacerSizeUsesDimension,
];
