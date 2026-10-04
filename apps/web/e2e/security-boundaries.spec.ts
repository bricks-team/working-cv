import { expect, test } from "./fixtures";

const serverUrl = `http://localhost:${process.env.E2E_SERVER_PORT ?? "8787"}`;
const origin = `http://localhost:${process.env.E2E_WEB_PORT ?? "3000"}`;
const jsonHeaders = { origin, "content-type": "application/json" };

test.use({ storageState: { cookies: [], origins: [] } });

const probes = [
  {
    name: "foreign-origin GraphQL",
    path: "/api/graphql",
    method: "POST",
    headers: { ...jsonHeaders, origin: "https://evil.example" },
    data: '{"query":"{ viewer { id } }"}',
    status: 403,
  },
  {
    name: "oversized multipart boundary",
    path: "/api/graphql",
    method: "POST",
    headers: { origin, "content-type": `multipart/form-data; boundary=${"a".repeat(252)}` },
    data: "--multipart",
    status: 415,
  },
  {
    name: "simple-request GraphQL CSRF",
    path: "/api/graphql",
    method: "POST",
    headers: { origin, "content-type": "text/plain" },
    data: '{"query":"{ viewer { id } }"}',
    status: 415,
  },
  { name: "GET GraphQL", path: "/api/graphql", method: "GET", status: 405 },
  {
    name: "GraphQL batch amplification",
    path: "/api/graphql",
    method: "POST",
    headers: jsonHeaders,
    data: '[{"query":"{ viewer { id } }"}]',
    status: 400,
  },
  {
    name: "oversized GraphQL body",
    path: "/api/graphql",
    method: "POST",
    headers: jsonHeaders,
    data: "x".repeat(2_000_001),
    status: 413,
  },
  { name: "anonymous account export", path: "/api/account/export", method: "GET", status: 401 },
  {
    name: "anonymous account deletion",
    path: "/api/account",
    method: "DELETE",
    headers: { origin },
    status: 401,
  },
  {
    name: "anonymous backup image import",
    path: "/api/account/import/images/11111111-1111-4111-8111-111111111111",
    method: "PUT",
    headers: { origin, "content-type": "image/webp" },
    data: "invalid",
    status: 401,
  },
];

for (const { name, path, status, ...options } of probes) {
  test(`@smoke rejects ${name}`, async ({ request }) => {
    const response = await request.fetch(`${serverUrl}${path}`, options);
    expect(response.status()).toBe(status);
  });
}

test("@smoke does not authenticate a forged session cookie", async ({ request }) => {
  const response = await request.post(`${serverUrl}/api/graphql`, {
    headers: { ...jsonHeaders, cookie: "better-auth.session_token=forged.invalid" },
    data: { query: "{ viewer { id } }" },
  });
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ data: { viewer: null } });
});
