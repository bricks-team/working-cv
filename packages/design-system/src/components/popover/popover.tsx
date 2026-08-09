import { Popover as BasePopover } from "@base-ui/react/popover";
import { type ComponentProps } from "react";
import { cn } from "../../cn";
import {
  anchoredFloatingSurfaceMotionClassName,
  floatingSurfaceBaseClassName,
} from "../../recipes/floating-surface";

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
            floatingSurfaceBaseClassName,
            "z-dropdown rounded-overlay p-dimension-3 text-body-small shadow-elevation-overlay",
            anchoredFloatingSurfaceMotionClassName,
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
