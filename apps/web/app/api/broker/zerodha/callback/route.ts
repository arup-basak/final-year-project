import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

type KiteSessionResponse = {
  status: "success" | "error";
  data?: {
    access_token: string;
    user_id: string;
    user_name: string;
    broker: string;
    email?: string;
    login_time?: string;
  };
  message?: string;
};

export async function GET(request: NextRequest) {
  const apiKey = process.env.ZERODHA_API_KEY;
  const apiSecret = process.env.ZERODHA_API_SECRET;
  const requestToken = request.nextUrl.searchParams.get("request_token");
  const origin = request.nextUrl.origin;

  if (!apiKey || !apiSecret) {
    return NextResponse.redirect(
      new URL("/portfolio?broker_error=zerodha_env_missing", origin),
    );
  }

  if (!requestToken) {
    return NextResponse.redirect(
      new URL("/portfolio?broker_error=zerodha_request_token_missing", origin),
    );
  }

  const checksum = createHash("sha256")
    .update(`${apiKey}${requestToken}${apiSecret}`)
    .digest("hex");

  const body = new URLSearchParams({
    api_key: apiKey,
    request_token: requestToken,
    checksum,
  });

  const response = await fetch("https://api.kite.trade/session/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "X-Kite-Version": "3",
    },
    body,
  });

  const payload = (await response.json()) as KiteSessionResponse;
  if (!response.ok || payload.status !== "success" || !payload.data?.access_token) {
    const redirect = new URL("/portfolio", origin);
    redirect.searchParams.set("broker_error", payload.message ?? "zerodha_token_failed");
    return NextResponse.redirect(redirect);
  }

  const redirect = NextResponse.redirect(new URL("/portfolio?broker=zerodha", origin));
  redirect.cookies.set("zerodha_access_token", payload.data.access_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
    path: "/",
    maxAge: 60 * 60 * 18,
  });
  redirect.cookies.set(
    "zerodha_profile",
    JSON.stringify({
      userId: payload.data.user_id,
      userName: payload.data.user_name,
      broker: payload.data.broker,
      loginTime: payload.data.login_time,
    }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 18,
    },
  );

  return redirect;
}
