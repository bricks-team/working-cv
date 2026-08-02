"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { type ComponentProps } from "react";
import { cn } from "../../cn";

type PositioningProps = Pick<
  ComponentProps<typeof BasePopover.Positioner>,
  "align" | "alignOffset" | "anchor" | "arrowPadding" | "side" | "sideOffset"
>;

function Content({
  align,
  alignOffset,
  anchor,
  arrowPadding,
  className,
  side,
  sideOffset = 8,
  ...props
}: ComponentProps<typeof BasePopover.Popup> & PositioningProps) {
  return (
    <BasePopover.Portal>
      <BasePopover.Positioner
        className="z-dropdown"
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        arrowPadding={arrowPadding}
        side={side}
        sideOffset={sideOffset}
      >
        <BasePopover.Popup
          className={cn(
            "z-dropdown rounded-overlay border border-stroke-neutral bg-background-layer-elevated p-dimension-3 text-body-small text-foreground-neutral shadow-elevation-overlay outline-none transition-[scale,opacity] duration-fast ease-easing-standard data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none",
            className,
          )}
          {...props}
        />
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}

export const Popover = Object.assign(BasePopover.Root, {
  Arrow: BasePopover.Arrow,
  Close: BasePopover.Close,
  Content,
  Description: BasePopover.Description,
  Root: BasePopover.Root,
  Title: BasePopover.Title,
  Trigger: BasePopover.Trigger,
});
