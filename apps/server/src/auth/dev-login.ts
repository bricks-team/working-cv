import { makeSignature } from "better-auth/crypto";
import { parseServerEnv, requireDbBinding, type ServerBindings } from "~/platform/env";

const DEV_USER_ID = "dev-user";
const DEV_SESSION_ID = "dev-session";
const DEV_SESSION_TOKEN = "working-cv-dev-session";
const DEV_SESSION_EXPIRES_AT = 4_102_444_800;
const SESSION_COOKIE_NAME = "better-auth.session_token";

export type DevAuthHandler = (request: Request) => Response | Promise<Response>;

export function createDevAuthHandler(bindings: ServerBindings): DevAuthHandler {
  return async (request) => {
    if (bindings.DEV_AUTH_ENABLED !== "true") {
      return new Response("Not Found", { status: 404 });
    }
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { Allow: "POST" },
      });
    }

    const env = parseServerEnv(bindings);
    const database = requireDbBinding(bindings.DB);
    const signature = await makeSignature(DEV_SESSION_TOKEN, env.BETTER_AUTH_SECRET);

    await database.batch([
      database
        .prepare(
          `INSERT INTO user (id, name, email, email_verified, username)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET name = excluded.name, email = excluded.email,
           email_verified = excluded.email_verified, username = excluded.username;`,
        )
        .bind(DEV_USER_ID, "Development User", "dev@example.com", 1, "dev-user"),
      database.prepare("DELETE FROM session WHERE user_id = ?;").bind(DEV_USER_ID),
      database
        .prepare(
          `INSERT INTO session (id, expires_at, token, user_id)
         VALUES (?, ?, ?, ?);`,
        )
        .bind(DEV_SESSION_ID, DEV_SESSION_EXPIRES_AT, DEV_SESSION_TOKEN, DEV_USER_ID),
    ]);

    return Response.json(
      { ok: true },
      {
        headers: {
          "Cache-Control": "no-store",
          "Set-Cookie": `${SESSION_COOKIE_NAME}=${DEV_SESSION_TOKEN}.${signature}; Path=/; HttpOnly; SameSite=Lax`,
        },
      },
    );
  };
}
