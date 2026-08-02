import type { PropsWithChildren } from "react";

export default function PublicLayout({ children }: PropsWithChildren) {
  return (
    <div className="mx-auto box-border flex min-h-dvh w-full min-w-0 max-w-4xl flex-1 flex-col px-app-inline">
      {children}
    </div>
  );
}
