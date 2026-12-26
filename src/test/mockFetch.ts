import { vi } from "vitest";
import { rawHistory, rawPosition } from "./fixtures";

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

type Handler = () => Response | Promise<Response>;

export function mockIssFetch(positionHandler?: Handler) {
  const fn = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/positions")) return jsonResponse(rawHistory());
    if (url.includes("/satellites/25544")) return positionHandler ? positionHandler() : jsonResponse(rawPosition());
    return jsonResponse({}, 404);
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}
