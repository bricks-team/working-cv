import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import "~/lib/i18n/locale-strategy";
import { paraglideMiddleware } from "~/paraglide/server";
import { applyWebSecurityHeaders } from "~/lib/security-headers";
import { handleSeoRoute } from "~/lib/seo-routes";

export default createServerEntry({
  async fetch(request) {
    const seoResponse = await handleSeoRoute(request);
    if (seoResponse) {
      return applyWebSecurityHeaders(seoResponse, request.url);
    }
    return paraglideMiddleware(request, async ({ request: localizedRequest }) =>
      applyWebSecurityHeaders(await handler.fetch(localizedRequest), localizedRequest.url),
    );
  },
});
