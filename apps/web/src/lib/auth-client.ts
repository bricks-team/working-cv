import type { BetterAuthOptions } from "better-auth";
import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { resolveBrowserApi } from "~/lib/browser-api/client";

interface AuthClientContract {
  options: BetterAuthOptions & {
    user: {
      additionalFields: {
        username: {
          input: true;
          required: false;
          type: "string";
        };
      };
    };
  };
}

export const authClient = createAuthClient({
  baseURL: resolveBrowserApi().serverUrl,
  fetchOptions: { credentials: "include" },
  plugins: [inferAdditionalFields<AuthClientContract>()],
});

export const { signIn, signOut } = authClient;
