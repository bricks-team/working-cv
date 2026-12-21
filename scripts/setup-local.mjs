import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { parseServerEnv } from "../apps/server/src/platform/env.ts";
import { parseWebEnv } from "../apps/web/src/constants/env-schema.ts";

const local = "apps/server/.env";
const wrangler = "apps/server/.dev.vars";
if (existsSync(local) && existsSync(wrangler)) {
  throw new Error("Wrangler ignores .env when .dev.vars exists. Choose one local configuration.");
}
if (!existsSync(local) && !existsSync(wrangler)) {
  const config = readFileSync(local + ".example", "utf8").replace(
    /(?<=^(?:BETTER_AUTH_SECRET|CV_DOCUMENT_KEY_V1)=).*$/gm,
    () => randomBytes(32).toString("base64url"),
  );
  const server = parseServerEnv(parseEnv(config));
  const web = parseWebEnv(parseEnv(readFileSync("apps/web/.env.development", "utf8")));
  if (server.BETTER_AUTH_URL !== web.VITE_SERVER_URL) {
    throw new Error("Local API and web origins disagree");
  }
  writeFileSync(local, config, { flag: "wx", mode: 0o600 });
}
