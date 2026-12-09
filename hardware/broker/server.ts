const MEASUREMENTS_PATH = "/api/bin/measurements";
const TARGET_URL = `http://10.61.0.66${MEASUREMENTS_PATH}`;
const PORT = Number(process.env.PORT ?? 3000);
const TIMEOUT_MS = 10_000;

function log(message: string) {
  console.log(`${new Date().toISOString()} ${message}`);
}

function maskToken(authorization: string | null) {
  if (!authorization) return "none";
  return `…${authorization.slice(-4)}`;
}

async function forward(request: Request, client: string) {
  const body = await request.text();
  const authorization = request.headers.get("authorization");
  log(`← ${client} token ${maskToken(authorization)} ${body}`);

  const headers: Record<string, string> = {
    "Content-Type": request.headers.get("content-type") ?? "application/json",
  };
  if (authorization) headers.Authorization = authorization;

  const started = performance.now();
  try {
    const upstream = await fetch(TARGET_URL, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const responseBody = await upstream.text();
    const duration = Math.round(performance.now() - started);
    log(`→ VM ${upstream.status} in ${duration} ms${responseBody ? ` ${responseBody}` : ""}`);
    return new Response(responseBody, {
      status: upstream.status,
      headers: { "Content-Type": upstream.headers.get("content-type") ?? "text/plain" },
    });
  } catch (error) {
    const duration = Math.round(performance.now() - started);
    const reason = error instanceof Error ? error.message : String(error);
    log(`→ VM unreachable after ${duration} ms, is OpenVPN on? ${reason}`);
    return new Response(null, { status: 502 });
  }
}

const server = Bun.serve({
  port: PORT,
  hostname: "0.0.0.0",
  async fetch(request, server) {
    const client = server.requestIP(request)?.address ?? "unknown";
    const { pathname } = new URL(request.url);
    if (request.method !== "POST" || pathname !== MEASUREMENTS_PATH) {
      log(`← ${client} ${request.method} ${pathname} → 404`);
      return new Response(null, { status: 404 });
    }
    return forward(request, client);
  },
});

log(`Forwarding POST :${server.port}${MEASUREMENTS_PATH} to ${TARGET_URL}`);
