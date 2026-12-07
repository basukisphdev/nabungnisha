import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

export const SESSION_COOKIE_NAME = "nabung_session";

function getConfiguredPin(): string {
  return process.env.APP_PIN?.trim() ?? "";
}

export function isPinEnabled(): boolean {
  return getConfiguredPin().length > 0;
}

function signToken(pin: string): string {
  const secret = process.env.CRON_SECRET?.trim() || `nabung-nisha-${pin}`;
  return createHmac("sha256", secret).update(`pin:${pin}`).digest("hex");
}

export function verifyPin(candidate: string): boolean {
  const configured = getConfiguredPin();
  if (!configured) return true;
  const a = Buffer.from(candidate.trim());
  const b = Buffer.from(configured);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function createSessionCookieValue(): string {
  const configured = getConfiguredPin();
  return signToken(configured);
}

export async function isAuthenticatedServer(): Promise<boolean> {
  if (!isPinEnabled()) return true;
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return false;
  const expected = createSessionCookieValue();
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function isAuthorizedApiRequest(req: NextRequest): boolean {
  if (!isPinEnabled()) return true;
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return false;
  const expected = createSessionCookieValue();
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function isAuthorizedCronRequest(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret) {
    const querySecret = req.nextUrl.searchParams.get("secret")?.trim();
    const authHeader = req.headers.get("authorization")?.trim();
    const bearer = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null;

    if (querySecret === cronSecret || bearer === cronSecret) {
      return true;
    }
  }
  return isAuthorizedApiRequest(req);
}
