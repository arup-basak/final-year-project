import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.ZERODHA_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "ZERODHA_API_KEY is not configured" },
      { status: 500 },
    );
  }

  const loginUrl = new URL("https://kite.zerodha.com/connect/login");
  loginUrl.searchParams.set("v", "3");
  loginUrl.searchParams.set("api_key", apiKey);

  return NextResponse.json({ loginUrl: loginUrl.toString() });
}
