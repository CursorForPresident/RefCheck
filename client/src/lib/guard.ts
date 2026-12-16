/** Local math challenge + honeypot helpers. No external captcha API. */

const CHALLENGE_KEY = "refcheck-guard-v1";
const RATE_KEY = "refcheck-auth-rate-v1";

export type GuardChallenge = {
  a: number;
  b: number;
  exp: number;
  token: string;
};

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function digest(value: string) {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function createGuardChallenge(): Promise<GuardChallenge> {
  const a = randomInt(2, 9);
  const b = randomInt(1, 8);
  const exp = Date.now() + 10 * 60 * 1000;
  const token = await digest(`refcheck-guard:${a}+${b}:${exp}`);
  const challenge = { a, b, exp, token };
  sessionStorage.setItem(CHALLENGE_KEY, JSON.stringify(challenge));
  return challenge;
}

export async function verifyGuardChallenge(answer: string, honeypot: string) {
  if (honeypot.trim()) return { ok: false as const, error: "Eingabe abgelehnt." };
  const raw = sessionStorage.getItem(CHALLENGE_KEY);
  if (!raw) return { ok: false as const, error: "Sicherheitsfrage abgelaufen. Bitte neu laden." };
  let challenge: GuardChallenge;
  try {
    challenge = JSON.parse(raw) as GuardChallenge;
  } catch {
    return { ok: false as const, error: "Sicherheitsfrage ungültig." };
  }
  if (Date.now() > challenge.exp) return { ok: false as const, error: "Sicherheitsfrage abgelaufen. Bitte neu laden." };
  const expected = await digest(`refcheck-guard:${challenge.a}+${challenge.b}:${challenge.exp}`);
  if (expected !== challenge.token) return { ok: false as const, error: "Sicherheitsfrage ungültig." };
  const parsed = Number(String(answer).trim());
  if (!Number.isFinite(parsed) || parsed !== challenge.a + challenge.b) {
    return { ok: false as const, error: "Die Rechenaufgabe ist nicht korrekt." };
  }
  sessionStorage.removeItem(CHALLENGE_KEY);
  return { ok: true as const };
}

export function checkAuthRateLimit(limit = 12, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  let bucket = { count: 0, resetAt: now + windowMs };
  try {
    const raw = localStorage.getItem(RATE_KEY);
    if (raw) bucket = JSON.parse(raw) as typeof bucket;
  } catch {
    /* ignore */
  }
  if (bucket.resetAt <= now) bucket = { count: 0, resetAt: now + windowMs };
  if (bucket.count >= limit) {
    return { ok: false as const, error: "Zu viele Versuche. Bitte etwa 15 Minuten warten." };
  }
  bucket.count += 1;
  localStorage.setItem(RATE_KEY, JSON.stringify(bucket));
  return { ok: true as const };
}
