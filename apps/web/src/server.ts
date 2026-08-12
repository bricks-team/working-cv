import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import "~/lib/i18n/locale-strategy";
import { paraglideMiddleware } from "~/paraglide/server";

export default createServerEntry({
  fetch(request) {
    return paraglideMiddleware(request, ({ request: localizedRequest }) =>
      handler.fetch(localizedRequest),
    );
  },
});
