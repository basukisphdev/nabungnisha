import { NextResponse, type NextRequest } from "next/server";
import {
  createSessionCookieValue,
  isAuthenticatedServer,
  isPinEnabled,
  SESSION_COOKIE_NAME,
  verifyPin,
} from "@/lib/auth";

export async function GET() {
  const pinEnabled = isPinEnabled();
  const authenticated = await isAuthenticatedServer();
  const configuredPin = process.env.APP_PIN?.trim() ?? "";
  return NextResponse.json(
    {
      pinEnabled,
      authenticated,
      pinLength: configuredPin.length || 6,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  if (!isPinEnabled()) {
    return NextResponse.json({ ok: true, authenticated: true });
  }

  const body = (await req.json().catch(() => ({}))) as { pin?: string };
  const pin = typeof body.pin === "string" ? body.pin : "";

  if (!verifyPin(pin)) {
    return NextResponse.json(
      { ok: false, message: "PIN salah. Coba lagi." },
      { status: 401 }
    );
  }

  const res = NextResponse.json({ ok: true, authenticated: true });
  res.cookies.set(SESSION_COOKIE_NAME, createSessionCookieValue(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
