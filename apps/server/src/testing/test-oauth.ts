import type { OAuthHelpers } from "@cloudflare/workers-oauth-provider";
import { vi } from "vitest";

export function createTestOAuth() {
  const finishUpstream = vi.fn<OAuthHelpers["finishUpstream"]>();
  const unwrapToken = vi.fn<OAuthHelpers["unwrapToken"]>();
  return {
    describeConsent: vi.fn<OAuthHelpers["describeConsent"]>(),
    isConsentRemembered: vi.fn<OAuthHelpers["isConsentRemembered"]>(),
    beginConsent: vi.fn<OAuthHelpers["beginConsent"]>(),
    approveConsent: vi.fn<OAuthHelpers["approveConsent"]>(),
    denyConsent: vi.fn<OAuthHelpers["denyConsent"]>(),
    beginUpstream: vi.fn<OAuthHelpers["beginUpstream"]>(),
    finishUpstream: finishUpstream as typeof finishUpstream & OAuthHelpers["finishUpstream"],
    parseAuthRequest: vi.fn<OAuthHelpers["parseAuthRequest"]>(),
    lookupClient: vi.fn<OAuthHelpers["lookupClient"]>(),
    completeAuthorization: vi.fn<OAuthHelpers["completeAuthorization"]>(),
    createClient: vi.fn<OAuthHelpers["createClient"]>(),
    listClients: vi.fn<OAuthHelpers["listClients"]>(),
    updateClient: vi.fn<OAuthHelpers["updateClient"]>(),
    deleteClient: vi.fn<OAuthHelpers["deleteClient"]>(),
    listUserGrants: vi.fn<OAuthHelpers["listUserGrants"]>(),
    revokeGrant: vi.fn<OAuthHelpers["revokeGrant"]>().mockResolvedValue(undefined),
    unwrapToken: unwrapToken as typeof unwrapToken & OAuthHelpers["unwrapToken"],
    exchangeToken: vi.fn<OAuthHelpers["exchangeToken"]>(),
    purgeExpiredData: vi.fn<OAuthHelpers["purgeExpiredData"]>(),
  } satisfies OAuthHelpers;
}
