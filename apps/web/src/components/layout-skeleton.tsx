import type { ReactNode } from "react";
import styles from "./layout-skeleton.module.css";

/** Children must be inert previews without fetching or persistence side effects. */
export function LayoutSkeleton({ children }: { readonly children: ReactNode }) {
  return (
    <div aria-hidden="true" className={styles.root} data-layout-skeleton="" inert>
      {children}
    </div>
  );
}
