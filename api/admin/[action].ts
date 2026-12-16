import { createHmac, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";

const COOKIE = "refcheck_admin";

function password() {
  return process.env.REFCHECK_ADMIN_PASSWORD ?? "";
}

function sign(exp: string) {
  return createHmac("sha256", password()).update(exp).digest("hex");
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function readCookie(header: string | undefined) {
  const pair = (header ?? "").split(";").map(part => part.trim()).find(part => part.startsWith(`${COOKIE}=`));
  if (!pair) return null;
  const [exp, mac] = decodeURIComponent(pair.slice(COOKIE.length + 1)).split(".");
  if (!exp || !mac || !password()) return null;
  if (!safeEqual(mac, sign(exp))) return null;
  if (Number(exp) < Date.now()) return null;
  return true;
}

function write(res: ServerResponse, status: number, body: unknown, cookie?: string) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json");
  res.setHeader("cache-control", "no-store");
  if (cookie) res.setHeader("set-cookie", cookie);
  res.end(JSON.stringify(body));
}

export default function handler(req: IncomingMessage & { query?: { action?: string } }, res: ServerResponse) {
  const action = req.query?.action ?? (req.url ?? "").split("?")[0].split("/").filter(Boolean).pop() ?? "";
  if (!password()) return write(res, 503, { ok: false });
  if (action === "session" && req.method === "GET") return write(res, readCookie(req.headers.cookie) ? 200 : 401, { ok: Boolean(readCookie(req.headers.cookie)) });
  if (action === "logout" && req.method === "POST") return write(res, 200, { ok: true }, `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0; Secure`);
  if (action === "login" && req.method === "POST") {
    let raw = "";
    req.on("data", chunk => { raw += chunk; if (raw.length > 4000) req.destroy(); });
    req.on("end", () => {
      let given = "";
      try { given = String(JSON.parse(raw).password ?? ""); } catch { given = ""; }
      if (!given || !safeEqual(given, password())) return write(res, 401, { ok: false });
      const exp = String(Date.now() + 12 * 60 * 60 * 1000);
      const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
      write(res, 200, { ok: true }, `${COOKIE}=${encodeURIComponent(`${exp}.${sign(exp)}`)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200${secure}`);
    });
    return;
  }
  write(res, 404, { ok: false });
}
