import type { ReactNode } from "react";
import styles from "./layout-skeleton.module.css";

export function LayoutSkeleton({ children }: { readonly children: ReactNode }) {
  return (
    <div aria-hidden="true" className={styles.root} data-layout-skeleton="" inert>
      {children}
    </div>
  );
}
