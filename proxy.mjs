const MAX_BYTES = 32_768;

function failure(status, detail) {
  return Response.json({detail}, {status, headers:{"Cache-Control":"private, no-store"}});
}

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array(0);
  const body = new Uint8Array(MAX_BYTES);
  let written = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) return body.subarray(0, written);
      if (written + value.byteLength > MAX_BYTES) {
        await reader.cancel();
        return null;
      }
      body.set(value, written);
      written += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
}

export async function onRequest({request, env}) {
  const here = new URL(request.url);
  const {method} = request;
  if (!here.pathname.startsWith("/v1/training/") || !["GET","POST"].includes(method)) {
    return failure(404, "Unknown game endpoint");
  }
  let target;
  try {
    target = new URL(env.GAME_API_ORIGIN);
    if (target.protocol !== "https:" || target.username || target.password || target.origin === here.origin ||
        (env.GAME_ORIGIN_SECRET && env.GAME_ORIGIN_SECRET.length < 32)) throw new Error("Invalid origin configuration");
  } catch {
    return failure(503, "The simulation server is not configured.");
  }

  const headers = new Headers({"Accept":"application/json"});
  if (env.GAME_ORIGIN_SECRET) headers.set("X-GoGlobal-Origin-Secret", env.GAME_ORIGIN_SECRET);
  const cookies = request.headers.get("Cookie");
  if (cookies) headers.set("Cookie", cookies);
  let body;
  if (method === "POST") {
    if (request.headers.get("Origin") !== here.origin) return failure(403, "Same origin required");
    if (request.headers.get("Content-Type")?.split(";",1)[0].trim() !== "application/json") {
      return failure(415, "Use a JSON request body");
    }
    body = await readBody(request);
    if (!body) return failure(413, "Request body too large");
    headers.set("Origin", here.origin);
    headers.set("Content-Type", "application/json");
  }
  target.pathname = here.pathname;
  target.search = here.search;
  try {
    const upstream = await fetch(target, {method, headers, body, redirect:"error"});
    const responseHeaders = new Headers(upstream.headers);
    responseHeaders.set("Cache-Control", "private, no-store");
    return new Response(upstream.body, {status:upstream.status, headers:responseHeaders});
  } catch {
    return failure(503, "The simulation server is unavailable.");
  }
}
