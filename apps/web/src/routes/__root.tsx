import { createRootRoute, HeadContent, Outlet } from "@tanstack/react-router";
import { Flex } from "@working-cv/design-system";
import { useEffect } from "react";
import { RelayProvider } from "~/providers/relay-provider";
import { ThemeProvider } from "~/providers/theme-provider";
import { ErrorContent } from "~/components/error-content";
import { NotFoundContent } from "~/components/not-found-content";
import { m } from "~/paraglide/messages";
import { getLocale } from "~/paraglide/runtime";
import { createPageHead } from "~/lib/page-metadata";

export const Route = createRootRoute({
  component: RootRoute,
  errorComponent: RootError,
  head: () => createPageHead("working.cv", { description: m.metadata_description() }),
  notFoundComponent: RootNotFound,
});

function RootRoute() {
  useEffect(() => {
    document.documentElement.lang = getLocale();
  }, []);

  return (
    <ThemeProvider>
      <RelayProvider>
        <HeadContent />
        <SkipLink />
        <Flex as="main" className="w-full min-w-0 flex-1" direction="column" id="main-content">
          <Outlet />
        </Flex>
      </RelayProvider>
    </ThemeProvider>
  );
}

function SkipLink() {
  return (
    <a
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-toast focus:rounded focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:shadow-md"
      href="#main-content"
    >
      {m.accessibility_skip_to_content()}
    </a>
  );
}

function RootError({ reset }: { reset: () => void }) {
  return (
    <ErrorContent
      description={m.error_description()}
      goHome={m.error_go_home()}
      retry={reset}
      title={m.error_title()}
      tryAgain={m.error_try_again()}
    />
  );
}

function RootNotFound() {
  return (
    <NotFoundContent
      description={m.not_found_description()}
      goHome={m.not_found_go_home()}
      title={m.not_found_title()}
    />
  );
}
