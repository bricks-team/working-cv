interface Env {
  ASSETS: Pick<Fetcher, "fetch">;
}

export default {
  async fetch(request, env): Promise<Response> {
    const response = await env.ASSETS.fetch(request);
    if (response.status !== 404 || new URL(request.url).pathname.includes(".")) {
      return response;
    }

    return env.ASSETS.fetch(new Request(new URL("/", request.url), request));
  },
} satisfies ExportedHandler<Env>;
