import { type ComponentProps } from "react";
import { cn } from "../../cn";
import { Box } from "../../layout";
import styles from "./skeleton.module.css";

export type SkeletonRadius = "0" | "8" | "10" | "16" | "full";
export type SkeletonTone = "neutral" | "accent";

export interface SkeletonProps extends ComponentProps<"div"> {
  radius?: SkeletonRadius;
  tone?: SkeletonTone;
}

export function Skeleton({ className, radius = "8", tone = "neutral", ...props }: SkeletonProps) {
  return (
    <Box
      {...props}
      aria-hidden="true"
      className={cn(styles.skeleton, className)}
      data-skeleton-radius={radius}
      data-skeleton-tone={tone}
    />
  );
}
