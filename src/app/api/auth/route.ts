import { NextRequest, NextResponse } from "next/server";
import {
  authenticateById,
  createAdminAccount,
  createSessionToken,
  getAdminUserById,
  listTeamMembers,
  SESSION_COOKIE_NAME,
  updateAdminUserWorkspace,
  verifySessionToken,
  type AdminRole,
} from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const userId = verifySessionToken(token);
  if (!userId) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }

  const user = await getAdminUserById(userId);
  if (!user) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }

  const team = await listTeamMembers();
  return NextResponse.json({
    authenticated: true,
    user,
    team,
  });
}

export async function POST(req: NextRequest) {
  let body: {
    mode?: "login" | "register" | "logout" | "update_workspace";
    userId?: string;
    displayName?: string;
    role?: AdminRole;
    password?: string;
    notes?: string;
    theme?: "dark" | "light";
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (body.mode === "logout") {
    const res = NextResponse.json({ ok: true });
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }

  if (body.mode === "login") {
    const result = await authenticateById({
      userId: body.userId || "",
      password: body.password || "",
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }
    const token = createSessionToken(result.user.userId);
    const team = await listTeamMembers();
    const res = NextResponse.json({ ok: true, user: result.user, team });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  }

  if (body.mode === "register") {
    const validRoles: AdminRole[] = ["Admin", "Manager", "Operator", "Support"];
    const role: AdminRole = validRoles.includes(body.role as AdminRole)
      ? (body.role as AdminRole)
      : "Operator";

    const result = await createAdminAccount({
      userId: body.userId || "",
      displayName: body.displayName || "",
      role,
      password: body.password || "",
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    const token = createSessionToken(result.user.userId);
    const team = await listTeamMembers();
    const res = NextResponse.json({ ok: true, user: result.user, team });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  }

  if (body.mode === "update_workspace") {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const userId = verifySessionToken(token);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const updated = await updateAdminUserWorkspace({
      userId,
      notes: body.notes,
      theme: body.theme,
      activity:
        body.notes !== undefined
          ? { action: "Updated personal workspace notes" }
          : undefined,
    });

    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, user: updated });
  }

  return NextResponse.json({ error: "Invalid auth mode" }, { status: 400 });
}
