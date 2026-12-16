import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";

const COOKIE = "refcheck_admin";
const MAX_BODY = 4000;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;

type Bucket = { count: number; resetAt: number };
const attempts = new Map<string, Bucket>();

function password() {
  return process.env.REFCHECK_ADMIN_PASSWORD ?? "";
}

function signingKey() {
  const secret = process.env.REFCHECK_SESSION_SECRET || password();
  return createHash("sha256").update(`refcheck-admin-v1:${secret}`).digest();
}

function sign(exp: string) {
  return createHmac("sha256", signingKey()).update(exp).digest("hex");
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function clientIp(req: IncomingMessage) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) return forwarded.split(",")[0].trim();
  return req.socket.remoteAddress || "unknown";
}

function takeAttempt(ip: string) {
  const now = Date.now();
  const bucket = attempts.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true as const };
  }
  if (bucket.count >= MAX_ATTEMPTS) return { ok: false as const, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  bucket.count += 1;
  return { ok: true as const };
}

function allowedOrigin(origin: string | undefined) {
  if (!origin) return false;
  try {
    const url = new URL(origin);
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1") return true;
    if (host === "refcheck-eta.vercel.app") return true;
    if (host === "refcheck-digitaleshandwerk.vercel.app") return true;
    if (/^refcheck-[a-z0-9-]+-digitaleshandwerk\.vercel\.app$/.test(host)) return true;
    if (/^refcheck-git-[a-z0-9-]+-digitaleshandwerk\.vercel\.app$/.test(host)) return true;
    return false;
  } catch {
    return false;
  }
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

function write(res: ServerResponse, status: number, body: unknown, cookie?: string, extraHeaders?: Record<string, string>) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json");
  res.setHeader("cache-control", "no-store");
  res.setHeader("x-content-type-options", "nosniff");
  if (extraHeaders) for (const [key, value] of Object.entries(extraHeaders)) res.setHeader(key, value);
  if (cookie) res.setHeader("set-cookie", cookie);
  res.end(JSON.stringify(body));
}

export default function handler(req: IncomingMessage & { query?: { action?: string } }, res: ServerResponse) {
  const action = req.query?.action ?? (req.url ?? "").split("?")[0].split("/").filter(Boolean).pop() ?? "";
  if (!password()) return write(res, 503, { ok: false, error: "Admin-Zugang ist noch nicht konfiguriert." });

  if (action === "session" && req.method === "GET") {
    return write(res, readCookie(req.headers.cookie) ? 200 : 401, { ok: Boolean(readCookie(req.headers.cookie)) });
  }

  if (action === "logout" && req.method === "POST") {
    return write(res, 200, { ok: true }, `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0; Secure`);
  }

  if (action === "login" && req.method === "POST") {
    if (!allowedOrigin(typeof req.headers.origin === "string" ? req.headers.origin : undefined)) {
      return write(res, 403, { ok: false, error: "Ungültige Herkunft." });
    }
    const ip = clientIp(req);
    const gate = takeAttempt(ip);
    if (!gate.ok) {
      return write(res, 429, { ok: false, error: "Zu viele Versuche. Bitte später erneut versuchen." }, undefined, {
        "retry-after": String(gate.retryAfter),
      });
    }

    let raw = "";
    req.on("data", chunk => {
      raw += chunk;
      if (raw.length > MAX_BODY) req.destroy();
    });
    req.on("end", () => {
      let given = "";
      let website = "";
      try {
        const body = JSON.parse(raw) as { password?: unknown; website?: unknown };
        given = String(body.password ?? "");
        website = String(body.website ?? "");
      } catch {
        given = "";
      }
      if (website.trim()) return write(res, 401, { ok: false, error: "Zugang abgelehnt." });
      if (!given || !safeEqual(given, password())) return write(res, 401, { ok: false, error: "Zugang abgelehnt." });
      const exp = String(Date.now() + 12 * 60 * 60 * 1000);
      const secure = process.env.NODE_ENV === "production" || Boolean(req.headers["x-forwarded-proto"] === "https") ? "; Secure" : "";
      write(
        res,
        200,
        { ok: true },
        `${COOKIE}=${encodeURIComponent(`${exp}.${sign(exp)}`)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200${secure}`,
      );
    });
    return;
  }

  write(res, 404, { ok: false, error: "Nicht gefunden." });
}
