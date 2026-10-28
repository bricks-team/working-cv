import { m } from "~/paraglide/messages";
import { FocusedPageShell } from "~/components/focused-page-shell";
import { LayoutSkeleton } from "~/components/layout-skeleton";
import { AuthForms } from "./auth-forms";

export function LoginContent({ callbackUrl }: { callbackUrl?: string }) {
  return (
    <FocusedPageShell aria-labelledby="login-title" contentSize="narrow">
      <h1
        className="page-enter text-balance text-center text-title font-semibold text-text-primary"
        id="login-title"
      >
        {m.login_title()}
      </h1>

      <div className="page-enter mt-7">
        <AuthForms callbackUrl={callbackUrl} />
      </div>
    </FocusedPageShell>
  );
}

export function LoginSkeleton() {
  return (
    <>
      <output aria-busy="true" className="sr-only">
        {m.login_loading()}
      </output>
      <FocusedPageShell contentSize="narrow">
        <LayoutSkeleton>
          <h1 className="text-balance text-center text-title font-semibold text-text-primary">
            {m.login_title()}
          </h1>
          <div className="mt-7">
            <AuthForms />
          </div>
        </LayoutSkeleton>
      </FocusedPageShell>
    </>
  );
}
