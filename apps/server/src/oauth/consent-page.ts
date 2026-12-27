import type { Locale } from "~/platform/language-preference";
import { oauthMessages } from "./messages";
import { MCP_SCOPES, type resolveMcpConsentScopes } from "./permissions";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const consentStyles = `
:root{color-scheme:light;--background-layer:oklch(1 0 none);--background-neutral:oklch(.9619 0 none);--foreground-neutral:oklch(.2044 0 none);--foreground-muted:oklch(.5103 0 none);--stroke-neutral:oklch(.9389 0 none);--stroke-focus:oklch(.2044 0 none);--brand:oklch(.2044 0 none);--on-brand:oklch(1 0 none);--shadow:0 12px 32px oklch(0 0 none / .16);--font-sans:"Pretendard Variable",Pretendard,ui-sans-serif,system-ui,sans-serif,"Apple SD Gothic Neo","Noto Sans KR"}
*{box-sizing:border-box}
body{align-items:center;background:var(--background-neutral);color:var(--foreground-neutral);display:flex;font-family:var(--font-sans);font-size:14px;font-synthesis:none;line-height:1.5;margin:0;min-height:100svh;padding:24px;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%}
main{background:var(--background-layer);border:1px solid var(--stroke-neutral);border-radius:16px;box-shadow:var(--shadow);margin:auto;max-width:480px;min-width:0;overflow-wrap:anywhere;padding:24px;width:100%}
main:lang(ko){word-break:keep-all;text-wrap:pretty}
.brand{display:flex}
.brand img{display:block;height:12px;width:auto}
h1{font-size:20px;font-weight:600;line-height:1.4;margin:24px 0 0;text-wrap:balance}
.lede{color:var(--foreground-muted);line-height:1.5;margin:8px 0 0}
.account{background:var(--background-neutral);border-radius:10px;font-size:14px;margin:24px 0 0;padding:12px 16px}
.account strong{font-weight:500}
.account+.account{margin-top:8px}
h2{font-size:14px;font-weight:500;line-height:1.5;margin:24px 0 0}
ul{display:grid;gap:8px;list-style:none;margin:12px 0 0;padding:0}
li{align-items:flex-start;border:1px solid var(--stroke-neutral);border-radius:10px;display:flex;gap:12px;padding:12px}
.permission-icon{align-items:center;display:flex;flex:0 0 18px;height:21px;justify-content:center}
.check{align-items:center;background:var(--brand);border-radius:9999px;color:var(--on-brand);display:flex;height:18px;justify-content:center;width:18px}
.check svg{display:block;height:14px;width:14px}
.permission-copy{min-width:0}
li strong{display:block;font-size:14px;font-weight:500;line-height:1.5}
li small{color:var(--foreground-muted);display:block;font-size:12px;line-height:1.5;margin-top:2px}
li code{display:inline-block;max-width:100%}
.security{color:var(--foreground-muted);font-size:12px;margin:12px 0 0}
label{align-items:flex-start;cursor:pointer;display:flex;gap:12px;width:100%}
input[type=checkbox]{accent-color:var(--brand);height:18px;margin:2px 0 0;width:18px;flex:0 0 18px}
.requirement{color:var(--foreground-muted);font-size:12px;white-space:nowrap}
.actions{display:grid;gap:12px;grid-template-columns:1fr 1fr;margin-top:24px}
button{border:1px solid transparent;border-radius:10px;cursor:pointer;font:600 14px/1.25 var(--font-sans);min-height:40px;padding:10px 14px;transition:background-color 100ms cubic-bezier(.2,0,0,1),scale 100ms cubic-bezier(.2,0,0,1)}
@media (prefers-reduced-motion:no-preference){button:active{scale:.96}}
button:focus-visible{outline:2px solid var(--stroke-focus);outline-offset:2px}
.approve{background:var(--brand);color:var(--on-brand)}
.deny{background:var(--background-neutral);color:var(--foreground-neutral)}
@media (hover:hover){.approve:hover{background:oklch(.145 0 none)}.deny:hover{background:oklch(.9389 0 none)}}
@media (min-width:480px){main{padding:32px}}
@media (max-width:479px){
  body{padding:12px}
  main{padding:16px}
  h1,h2,.account,.actions{margin-top:16px}
  li,.account{padding:10px}
  li,label,.actions{gap:8px}
  button{padding-inline:8px;min-height:44px}
}
@media (prefers-reduced-motion:reduce){button{transition:none}}
@media (prefers-color-scheme:dark){:root{color-scheme:dark;--background-layer:oklch(.145 0 none);--background-neutral:oklch(.1 0 none);--foreground-neutral:oklch(.9619 0 none);--foreground-muted:oklch(.8373 0 none);--stroke-neutral:oklch(.2044 0 none);--stroke-focus:oklch(.9619 0 none);--brand:oklch(.9619 0 none);--on-brand:oklch(.2044 0 none);--shadow:0 12px 32px oklch(0 0 none / .32)}}
@media (prefers-color-scheme:dark) and (hover:hover){.approve:hover{background:oklch(.9001 0 none)}.deny:hover{background:oklch(.2044 0 none)}}
`;

const checkIcon = `<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M5 12l5 5l10 -10"/></svg>`;

function renderOAuthPage(
  locale: Locale,
  title: string,
  body: string,
  status: number,
  redirectOrigin?: string,
) {
  return new Response(
    `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${title}</title><style>${consentStyles}</style></head><body><main><header class="brand"><img alt="working.cv" src="https://www.working.cv/working-cv-wordmark.svg"></header>${body}</main></body></html>`,
    {
      headers: {
        "cache-control": "private, no-store",
        "content-security-policy": `default-src 'none'; img-src https://www.working.cv; style-src 'unsafe-inline'; form-action 'self'${redirectOrigin ? ` ${redirectOrigin}` : ""}; frame-ancestors 'none'`,
        "content-type": "text/html; charset=utf-8",
        "x-content-type-options": "nosniff",
      },
      status,
    },
  );
}

export function renderOAuthConsentPage({
  clientName,
  email,
  locale,
  scopes,
  redirectOrigin,
}: {
  readonly clientName: string;
  readonly email: string;
  readonly locale: Locale;
  readonly scopes: ReturnType<typeof resolveMcpConsentScopes>;
  readonly redirectOrigin: string;
}) {
  const copy = oauthMessages[locale];
  const permissions = MCP_SCOPES.flatMap((scope) => {
    const permission = scopes.find((entry) => entry.scope === scope);
    if (!permission) return [];
    const { required, checked } = permission;
    const [title, description] = copy.permissions[scope];
    const label = `<span class="permission-copy"><strong>${title} <span class="requirement">(${required ? copy.required : copy.optional})</span></strong><small>${description} <code>${scope}</code></small></span>`;
    return required
      ? `<li><span class="permission-icon" aria-hidden="true"><span class="check">${checkIcon}</span></span>${label}</li>`
      : `<li><label><input type="checkbox" name="scope" value="${scope}"${checked ? " checked" : ""}>${label}</label></li>`;
  }).join("");

  return renderOAuthPage(
    locale,
    copy.title,
    `<h1>${escapeHtml(copy.connect(clientName))}</h1><p class="lede">${copy.request}</p><p class="account">${copy.account} <strong>${escapeHtml(email)}</strong></p><p class="account">${copy.redirect} <strong>${escapeHtml(redirectOrigin)}</strong></p><form method="post"><h2>${copy.requestedPermissions}</h2><ul>${permissions}</ul><p class="security">${copy.security}</p><div class="actions"><button class="deny" name="decision" value="deny">${copy.deny}</button><button class="approve" name="decision" value="approve">${copy.approve}</button></div></form>`,
    200,
    redirectOrigin,
  );
}

export function renderOAuthErrorPage(
  locale: Locale,
  reason: "invalidRequest" | "unknownClient" | "noPermissions",
) {
  const copy = oauthMessages[locale];
  return renderOAuthPage(
    locale,
    `${copy[reason]} · working.cv`,
    `<h1>${copy[reason]}</h1><p class="lede">${reason === "noPermissions" ? copy.selectPermission : copy.retry}</p>`,
    400,
  );
}
