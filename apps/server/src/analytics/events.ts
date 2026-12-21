import type { ServerBindings } from "~/platform/env";

const ACTIONS = new Set(["shown", "clicked", "mutated"]);
const EVENT_NAME_PATTERN = /^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/;
const MAX_BODY_SIZE = 4_096;
const MAX_BATCH_SIZE = 20;

interface ProductEvent {
  action: string;
  locale: string;
  name: string;
  path: string;
}

function isProductEvent(value: unknown): value is ProductEvent {
  if (!value || typeof value !== "object") return false;
  const event = value as Record<string, unknown>;
  return (
    typeof event.action === "string" &&
    ACTIONS.has(event.action) &&
    typeof event.name === "string" &&
    event.name.length <= 80 &&
    EVENT_NAME_PATTERN.test(event.name) &&
    typeof event.path === "string" &&
    event.path.startsWith("/") &&
    !event.path.includes("?") &&
    event.path.length <= 160 &&
    typeof event.locale === "string" &&
    event.locale.length >= 2 &&
    event.locale.length <= 16
  );
}

export function createEventsHandler(bindings: Pick<ServerBindings, "EVENTS">) {
  return async (request: Request): Promise<Response> => {
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > MAX_BODY_SIZE) return new Response("Payload Too Large", { status: 413 });

    const body = await request.text();
    if (body.length > MAX_BODY_SIZE) return new Response("Payload Too Large", { status: 413 });

    let payload: unknown;
    try {
      payload = JSON.parse(body);
    } catch {
      return new Response("Bad Request", { status: 400 });
    }

    const events = (payload as { events?: unknown })?.events;
    if (
      !Array.isArray(events) ||
      events.length === 0 ||
      events.length > MAX_BATCH_SIZE ||
      !events.every(isProductEvent)
    ) {
      return new Response("Bad Request", { status: 400 });
    }

    for (const event of events) {
      bindings.EVENTS?.writeDataPoint({
        blobs: [event.action, event.name, event.path, event.locale],
        doubles: [1],
        indexes: [event.name],
      });
    }
    return new Response(null, { status: 204 });
  };
}
