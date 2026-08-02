"use client";

import { WorkingCvWordmark } from "@working-cv/icon";
import { cn } from "@working-cv/design-system";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { fadeIn } from "~/lib/animations";
import { FocusedPageShell } from "./focused-page-shell";

interface FeedbackPageContentProps {
  actions: ReactNode;
  description: string;
  descriptionRole?: "alert";
  title: string;
}

export function FeedbackPageContent({
  actions,
  description,
  descriptionRole,
  title,
}: FeedbackPageContentProps) {
  const reducedMotion = useReducedMotion() ?? false;

  return (
    <FocusedPageShell aria-label={title} contentSize="standard">
      <motion.div className="flex justify-center" {...fadeIn(0, reducedMotion)}>
        <WorkingCvWordmark className="h-5 w-auto" />
      </motion.div>

      <motion.h1
        className="mt-12 text-balance break-keep text-center font-semibold text-text-primary text-title"
        {...fadeIn(0.15, reducedMotion)}
      >
        {title}
      </motion.h1>

      <motion.p
        className="mx-auto mt-4 max-w-md text-balance break-keep text-center text-body-small text-foreground-muted"
        role={descriptionRole}
        {...fadeIn(0.3, reducedMotion)}
      >
        {description}
      </motion.p>

      <motion.div
        className={cn("mt-8 flex flex-wrap items-center justify-center gap-3")}
        {...fadeIn(0.45, reducedMotion)}
      >
        {actions}
      </motion.div>
    </FocusedPageShell>
  );
}
