import type { PropsWithChildren } from "react";

export function DocumentPage({ children }: PropsWithChildren) {
  return (
    <div className="mx-auto w-full max-w-2xl py-16 sm:py-20">
      <article className="prose-article">{children}</article>
    </div>
  );
}
