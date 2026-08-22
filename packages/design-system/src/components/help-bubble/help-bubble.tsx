import { Popover as BasePopover } from "@base-ui/react/popover";
import { type ComponentProps, type ReactNode } from "react";
import { cn } from "../../cn";
import { anchoredFloatingSurfaceMotionClassName } from "../../recipes/floating-surface";

type PositioningProps = Pick<
  ComponentProps<typeof BasePopover.Positioner>,
  "align" | "alignOffset" | "anchor" | "side" | "sideOffset"
>;

interface ContentProps
  extends Omit<ComponentProps<typeof BasePopover.Popup>, "children" | "title">, PositioningProps {
  arrow?: boolean;
  children: ReactNode;
}

function Content({
  align,
  alignOffset,
  anchor,
  arrow = true,
  children,
  className,
  side = "top",
  sideOffset,
  ...props
}: ContentProps) {
  return (
    <BasePopover.Portal>
      <BasePopover.Positioner
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        arrowPadding={14}
        className="z-overlay"
        side={side}
        sideOffset={sideOffset ?? (arrow ? 7 : 4)}
      >
        <BasePopover.Popup
          className={cn(
            "z-overlay max-w-64 whitespace-pre-line break-keep text-pretty rounded-control-small bg-background-neutral-inverted px-dimension-3 py-dimension-2-5 text-caption text-foreground-neutral-inverted leading-normal shadow-elevation-raised outline-none",
            anchoredFloatingSurfaceMotionClassName,
            className,
          )}
          {...props}
        >
          <BasePopover.Title className="font-medium">{children}</BasePopover.Title>
          {arrow ? (
            <BasePopover.Arrow
              className="fill-background-neutral-inverted [&>svg]:h-2 [&>svg]:w-3"
              data-help-bubble-arrow=""
            />
          ) : null}
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}

export const HelpBubble = Object.assign(BasePopover.Root, {
  Content,
  Root: BasePopover.Root,
  Trigger: BasePopover.Trigger,
});
