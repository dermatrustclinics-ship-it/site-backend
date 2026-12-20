import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export const SESSION_COOKIE_NAME = "dt_admin_session";
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const CAPTCHA_TTL_MS = 5 * 60 * 1000; // 5 minutes

function getSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    "dermatrust_dev_fallback_secret_change_in_prod"
  );
}

function signPayload(payload: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createCaptchaChallenge(): { question: string; token: string } {
  const a = crypto.randomInt(2, 16);
  const b = crypto.randomInt(1, 10);
  const useAdd = crypto.randomInt(0, 2) === 0;
  const question = useAdd ? `${a} + ${b} = ?` : `${a + b} - ${b} = ?`;
  const answer = useAdd ? String(a + b) : String(a);
  const expiresAt = Date.now() + CAPTCHA_TTL_MS;
  const nonce = crypto.randomBytes(6).toString("hex");
  const payload = Buffer.from(`${answer}|${expiresAt}|${nonce}`).toString(
    "base64url"
  );
  const sig = signPayload(payload);
  return { question, token: `${payload}.${sig}` };
}

export function verifyCaptchaChallenge(
  token: string,
  userAnswer: string
): boolean {
  if (!token || !userAnswer) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = signPayload(payload);
  if (!safeEqual(sig, expectedSig)) return false;

  const decoded = Buffer.from(payload, "base64url").toString("utf8");
  const [expectedAnswer, expiresStr] = decoded.split("|");
  const expiresAt = Number(expiresStr);
  if (!expectedAnswer || !Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return false;
  }

  return safeEqual(userAnswer.trim(), expectedAnswer);
}

export function verifyAdminCredentials(
  username: string,
  password: string
): boolean {
  const expectedUser = process.env.ADMIN_USERNAME || "admin";
  const expectedPass = process.env.ADMIN_PASSWORD || "DermaTrust@2026";
  return (
    safeEqual(username.trim(), expectedUser) &&
    safeEqual(password, expectedPass)
  );
}

export function createAdminSessionToken(username: string): string {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(`${username}|${expiresAt}`).toString(
    "base64url"
  );
  const sig = signPayload(payload);
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = signPayload(payload);
  if (!safeEqual(sig, expectedSig)) return false;

  const decoded = Buffer.from(payload, "base64url").toString("utf8");
  const [username, expiresStr] = decoded.split("|");
  const expiresAt = Number(expiresStr);
  if (!username || !Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return false;
  }
  return true;
}

export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const token = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  if (!verifyAdminSessionToken(token)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}
