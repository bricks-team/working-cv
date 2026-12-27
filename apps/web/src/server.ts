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
    return paraglideMiddleware(request, async ({ request: localizedRequest }) => {
      const response = await handler.fetch(localizedRequest);
      const isPrivate = response.headers.get("cache-control")?.includes("private");
      const secured = applyWebSecurityHeaders(response, localizedRequest.url);
      if (secured.headers.get("cache-control")?.includes("no-transform") && !isPrivate) {
        const { clientAcceptEncoding = "" } = (request.cf ?? {}) as IncomingRequestCfProperties;
        const clientCodings = clientAcceptEncoding
          .toLowerCase()
          .split(",")
          .map((entry) => entry.split(";").map((part) => part.trim()));
        const encoding = ["br", "gzip"].find((coding) =>
          clientCodings.some(
            ([name, weight = "q=1"]) => name === coding && Number(weight.slice(2)) > 0,
          ),
        );
        secured.headers.append("vary", "Accept-Encoding");
        if (encoding) secured.headers.set("content-encoding", encoding);
      }
      return secured;
    });
  },
});
