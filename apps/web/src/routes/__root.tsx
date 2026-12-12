import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import "~/lib/i18n/locale-strategy";
import { Flex } from "@working-cv/design-system";
import type { ReactNode } from "react";
import { CvViewReferrerProvider } from "~/lib/cv-view-beacon";
import { RelayProvider } from "~/providers/relay-provider";
import { ThemeProvider } from "~/providers/theme-provider";
import { TelemetryProvider } from "~/lib/telemetry";
import { ErrorContent } from "~/components/error-content";
import { NotFoundContent } from "~/components/not-found-content";
import { m } from "~/paraglide/messages";
import { getLocale } from "~/paraglide/runtime";
import { createPageHead } from "~/lib/page-metadata";
import { getThemeBootstrapScript } from "~/lib/theme";
import appCss from "~/styles/globals.css?url";
import "@fontsource-variable/geist-mono/wght.css";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";

export function createRootHead() {
  const pageHead = createPageHead("working.cv", { description: m.metadata_description() });
  return {
    links: [
      ...pageHead.links,
      { href: appCss, rel: "stylesheet" },
      { href: "/favicon.svg", rel: "icon", type: "image/svg+xml" },
      { href: "/favicon.ico", rel: "icon", sizes: "any" },
      { href: "/favicon-32x32.png", rel: "icon", sizes: "32x32", type: "image/png" },
      { href: "/favicon-16x16.png", rel: "icon", sizes: "16x16", type: "image/png" },
      { href: "/apple-touch-icon.png", rel: "apple-touch-icon", sizes: "180x180" },
    ],
    meta: [
      { charSet: "utf-8" },
      { content: "width=device-width, initial-scale=1.0", name: "viewport" },
      { content: "#ffffff", media: "(prefers-color-scheme: light)", name: "theme-color" },
      { content: "#030303", media: "(prefers-color-scheme: dark)", name: "theme-color" },
      { content: "website", property: "og:type" },
      { content: "working.cv", property: "og:site_name" },
      { content: "https://www.working.cv/og-image.png", property: "og:image" },
      { content: "image/png", property: "og:image:type" },
      { content: "1200", property: "og:image:width" },
      { content: "630", property: "og:image:height" },
      { content: "WORKING.CV", property: "og:image:alt" },
      { content: "summary_large_image", name: "twitter:card" },
      { content: "https://www.working.cv/og-image.png", name: "twitter:image" },
      { content: "WORKING.CV", name: "twitter:image:alt" },
      ...pageHead.meta,
    ],
    scripts: [{ children: getThemeBootstrapScript() }],
  };
}

export const Route = createRootRoute({
  component: RootRoute,
  errorComponent: () => <ErrorContent />,
  head: createRootHead,
  notFoundComponent: RootNotFound,
  onError: (error) => console.error("Unhandled route error", error),
  shellComponent: RootDocument,
});

function RootRoute() {
  return (
    <ThemeProvider>
      <TelemetryProvider>
        <RelayProvider>
          <CvViewReferrerProvider>
            <Outlet />
          </CvViewReferrerProvider>
        </RelayProvider>
      </TelemetryProvider>
    </ThemeProvider>
  );
}

export function MainContent({ children }: { readonly children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <Flex
        as="main"
        className="w-full min-w-0 flex-1"
        direction="column"
        id="main-content"
        tabIndex={-1}
      >
        {children}
      </Flex>
    </>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang={getLocale()} suppressHydrationWarning>
      <head>
        <HeadContent />
        <style>{`html{background-color:#fff;color-scheme:light}html[data-theme="dark"]{background-color:oklch(0.1 0 none);color-scheme:dark}`}</style>
      </head>
      <body>
        <div className="flex w-full min-w-0 flex-1 flex-col" id="root">
          <MainContent>{children}</MainContent>
        </div>
        <Scripts />
      </body>
    </html>
  );
}

function SkipLink() {
  return (
    <a
      className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-4 focus-visible:start-4 focus-visible:z-toast focus-visible:rounded-control focus-visible:bg-surface focus-visible:px-4 focus-visible:py-2 focus-visible:text-sm focus-visible:shadow-md"
      href="#main-content"
    >
      {m.accessibility_skip_to_content()}
    </a>
  );
}

function RootNotFound() {
  return (
    <NotFoundContent
      description={m.not_found_page_description()}
      goHome={m.not_found_go_home()}
      title={m.not_found_page_title()}
    />
  );
}
