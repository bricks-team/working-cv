import { type ComponentProps, type CSSProperties } from "react";
import { cn } from "../../cn";
import styles from "./skeleton.module.css";

export type SkeletonRadius = "0" | "8" | "16" | "full";
export type SkeletonTone = "neutral" | "accent";

export interface SkeletonProps extends ComponentProps<"div"> {
  height?: CSSProperties["height"];
  radius?: SkeletonRadius;
  tone?: SkeletonTone;
  width?: CSSProperties["width"];
}

export function Skeleton({
  className,
  height,
  radius = "8",
  style,
  tone = "neutral",
  width,
  ...props
}: SkeletonProps) {
  return (
    <div
      {...props}
      aria-hidden="true"
      className={cn(styles.skeleton, className)}
      data-skeleton-radius={radius}
      data-skeleton-tone={tone}
      style={{ height, width, ...style }}
    />
  );
}
