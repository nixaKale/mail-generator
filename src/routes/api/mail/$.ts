import { createFileRoute } from "@tanstack/react-router";

const UPSTREAM = "https://api.mail.tm";
const ID = "[A-Za-z0-9]{1,64}";
const RULES: Array<[string, RegExp]> = [
  ["GET", /^domains$/],
  ["POST", /^accounts$/],
  ["DELETE", new RegExp(`^accounts/${ID}$`)],
  ["POST", /^token$/],
  ["GET", /^messages$/],
  ["GET", new RegExp(`^messages/${ID}$`)],
  ["PATCH", new RegExp(`^messages/${ID}$`)],
];

async function proxy(request: Request, rawSplat: string) {
  const splat = rawSplat.replace(/^\/+/, "");
  const method = request.method;
  if (!RULES.some(([m, re]) => m === method && re.test(splat))) {
    return Response.json({ error: "Not allowed" }, { status: 404 });
  }
  const url = new URL(request.url);
  const page = url.searchParams.get("page");
  const target = `${UPSTREAM}/${splat}${page && /^\d{1,3}$/.test(page) ? `?page=${page}` : ""}`;
  const headers: Record<string, string> = { Accept: "application/json" };
  const auth = request.headers.get("authorization");
  if (auth && /^Bearer [\w.-]{10,2048}$/.test(auth)) headers["Authorization"] = auth;
  let body: string | null = null;
  if (method !== "GET") {
    body = await request.text();
    if (body.length > 4096) return Response.json({ error: "Too large" }, { status: 413 });
    headers["Content-Type"] =
      method === "PATCH" ? "application/merge-patch+json" : "application/json";
  }
  try {
    const res = await fetch(target, { method, headers, body, signal: AbortSignal.timeout(15000) });
    return new Response(res.status === 204 ? null : await res.text(), {
      status: res.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: "Upstream unavailable" }, { status: 502 });
  }
}

export const Route = createFileRoute("/api/mail/$")({
  server: {
    handlers: {
      GET: ({ request, params }: { request: Request; params: { _splat?: string } }) =>
        proxy(request, params._splat ?? ""),
      POST: ({ request, params }: { request: Request; params: { _splat?: string } }) =>
        proxy(request, params._splat ?? ""),
      PATCH: ({ request, params }: { request: Request; params: { _splat?: string } }) =>
        proxy(request, params._splat ?? ""),
      DELETE: ({ request, params }: { request: Request; params: { _splat?: string } }) =>
        proxy(request, params._splat ?? ""),
    },
  },
});
