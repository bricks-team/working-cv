import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import "~/lib/i18n/locale-strategy";
import { paraglideMiddleware } from "~/paraglide/server";
import { applyWebSecurityHeaders } from "~/lib/security-headers";

export default createServerEntry({
  fetch(request) {
    return paraglideMiddleware(request, async ({ request: localizedRequest }) =>
      applyWebSecurityHeaders(await handler.fetch(localizedRequest), localizedRequest.url),
    );
  },
});
