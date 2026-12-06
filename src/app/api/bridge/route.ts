import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  updateAdminUserWorkspace,
  verifySessionToken,
} from "@/lib/admin-auth";

const MAIN_SITE_URL =
  process.env.OROX_MAIN_SITE_URL || "https://orox-website.vercel.app";
const ADMIN_API_KEY =
  process.env.OROX_ADMIN_API_KEY || "orox-admin-bridge-2026";

export async function GET(req: NextRequest) {
  const userId = verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const startedAt = Date.now();
  try {
    const res = await fetch(`${MAIN_SITE_URL}/api/admin/overview`, {
      headers: { "x-orox-admin-key": ADMIN_API_KEY },
      cache: "no-store",
    });
    const latencyMs = Date.now() - startedAt;
    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        {
          ok: false,
          connected: false,
          siteUrl: MAIN_SITE_URL,
          latencyMs,
          error: `Main site returned HTTP ${res.status}: ${errText.slice(0, 120)}`,
        },
        { status: 502 }
      );
    }

    const data = await res.json();
    return NextResponse.json({
      ...data,
      connected: true,
      latencyMs,
      siteUrl: MAIN_SITE_URL,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        connected: false,
        siteUrl: MAIN_SITE_URL,
        error: err instanceof Error ? err.message : "Failed to reach main site",
      },
      { status: 502 }
    );
  }
}

export async function POST(req: NextRequest) {
  const userId = verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    action?: string;
    id?: string;
    status?: string;
    config?: Record<string, unknown>;
    chatMessage?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Allow testing the live ORoX Assistant directly from the Admin Panel
  if (body.action === "test_chatbot") {
    try {
      const res = await fetch(`${MAIN_SITE_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: body.chatMessage || "What is ORoX?" }),
      });
      const data = await res.json();
      await updateAdminUserWorkspace({
        userId,
        activity: {
          action: "Tested live ORoX Assistant",
          target: body.chatMessage || "What is ORoX?",
        },
      });
      return NextResponse.json({ ok: res.ok, chat: data });
    } catch (err) {
      return NextResponse.json(
        {
          ok: false,
          error: err instanceof Error ? err.message : "Chatbot test failed",
        },
        { status: 502 }
      );
    }
  }

  try {
    const res = await fetch(`${MAIN_SITE_URL}/api/admin/manage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-orox-admin-key": ADMIN_API_KEY,
      },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: data.error || "Action failed on main site" },
        { status: res.status }
      );
    }

    const updatedUser = await updateAdminUserWorkspace({
      userId,
      activity: {
        action: `Executed ${body.action || "maintenance action"}`,
        target: body.id || (body.status ? `status=${body.status}` : "site-config"),
      },
    });

    return NextResponse.json({
      ...data,
      user: updatedUser,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Bridge request failed",
      },
      { status: 502 }
    );
  }
}
