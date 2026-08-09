export const floatingSurfaceBaseClassName =
  "border border-stroke-control bg-background-layer-elevated text-foreground-neutral outline-none";

export const floatingSurfaceMotionClassName =
  "transition-[scale,opacity] duration-fast ease-easing-standard data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0 motion-reduce:transition-none";

export const anchoredFloatingSurfaceMotionClassName = `${floatingSurfaceMotionClassName} [transform-origin:var(--transform-origin)]`;
