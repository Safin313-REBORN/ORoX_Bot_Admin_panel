import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export type AdminRole = "Admin" | "Manager" | "Operator" | "Support";

export interface ActivityEntry {
  id: string;
  action: string;
  target?: string;
  at: string;
}

export interface AdminUserRecord {
  userId: string;
  displayName: string;
  role: AdminRole;
  passwordHash: string;
  notes: string;
  theme: "dark" | "light";
  activityLog: ActivityEntry[];
  createdAt: string;
  lastLoginAt: string;
}

export interface PublicAdminUser {
  userId: string;
  displayName: string;
  role: AdminRole;
  notes: string;
  theme: "dark" | "light";
  activityLog: ActivityEntry[];
  createdAt: string;
  lastLoginAt: string;
}

export interface TeamMemberSummary {
  userId: string;
  displayName: string;
  role: AdminRole;
  createdAt: string;
  lastLoginAt: string;
}

export const SESSION_COOKIE_NAME = "orox_admin_session";
const SESSION_SECRET =
  process.env.OROX_ADMIN_SESSION_SECRET || "orox-admin-panel-secret-2026-v1";

function getStorePath(): string {
  const baseDir =
    process.env.VERCEL === "1"
      ? path.join(os.tmpdir(), "orox-admin-panel")
      : path.join(process.cwd(), ".data");
  return path.join(baseDir, "admin-users.json");
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derived = crypto.scryptSync(password, salt, 64);
  return (
    keyBuf.length === derived.length && crypto.timingSafeEqual(keyBuf, derived)
  );
}

function defaultSeedUsers(): AdminUserRecord[] {
  const now = new Date().toISOString();
  return [
    {
      userId: "admin",
      displayName: "ORoX Root Admin",
      role: "Admin",
      passwordHash: hashPassword(process.env.OROX_DEFAULT_ADMIN_PASS || "orox2026"),
      notes:
        "Root operator workspace for ORoX Robotics. Monitor Batch 01 pre-orders, respond to waitlist leads, and keep the main storefront synced.",
      theme: "dark",
      activityLog: [
        {
          id: "seed-act-1",
          action: "Initialized ORoX Admin Command Center",
          target: "https://orox-website.vercel.app",
          at: now,
        },
      ],
      createdAt: now,
      lastLoginAt: now,
    },
  ];
}

let memoryStore: AdminUserRecord[] | null = null;

async function readUsers(): Promise<AdminUserRecord[]> {
  const filePath = getStorePath();
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as AdminUserRecord[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryStore = parsed;
      return parsed;
    }
  } catch {
    // Fall back to memory or seed
  }
  if (memoryStore && memoryStore.length > 0) {
    return memoryStore;
  }
  const seeded = defaultSeedUsers();
  memoryStore = seeded;
  await writeUsers(seeded);
  return seeded;
}

async function writeUsers(users: AdminUserRecord[]): Promise<void> {
  memoryStore = users;
  const filePath = getStorePath();
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(users, null, 2), "utf8");
  } catch {
    // Keep memoryStore as fallback on read-only environments
  }
}

export function toPublicUser(u: AdminUserRecord): PublicAdminUser {
  return {
    userId: u.userId,
    displayName: u.displayName,
    role: u.role,
    notes: u.notes,
    theme: u.theme,
    activityLog: u.activityLog,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
  };
}

export async function listTeamMembers(): Promise<TeamMemberSummary[]> {
  const users = await readUsers();
  return users.map((u) => ({
    userId: u.userId,
    displayName: u.displayName,
    role: u.role,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
  }));
}

export async function authenticateById(params: {
  userId: string;
  password: string;
}): Promise<
  { ok: true; user: PublicAdminUser } | { ok: false; error: string }
> {
  const normalizedId = params.userId.trim().toLowerCase();
  if (!normalizedId || !params.password) {
    return { ok: false, error: "User ID and password are required." };
  }

  const users = await readUsers();
  const idx = users.findIndex((u) => u.userId.toLowerCase() === normalizedId);
  if (idx === -1) {
    return {
      ok: false,
      error: `No operator found with ID "${params.userId.trim()}". Create an account first.`,
    };
  }

  const found = users[idx];
  if (!verifyPassword(params.password, found.passwordHash)) {
    return { ok: false, error: "Incorrect password for this User ID." };
  }

  const now = new Date().toISOString();
  const updated: AdminUserRecord = {
    ...found,
    lastLoginAt: now,
    activityLog: [
      {
        id: crypto.randomUUID(),
        action: "Signed in to Admin Panel",
        at: now,
      },
      ...found.activityLog,
    ].slice(0, 40),
  };
  users[idx] = updated;
  await writeUsers(users);
  return { ok: true, user: toPublicUser(updated) };
}

export async function createAdminAccount(params: {
  userId: string;
  displayName: string;
  role: AdminRole;
  password: string;
}): Promise<
  { ok: true; user: PublicAdminUser } | { ok: false; error: string }
> {
  const normalizedId = params.userId.trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,28}$/.test(normalizedId)) {
    return {
      ok: false,
      error:
        "User ID must be 3-28 characters (letters, numbers, dot, underscore, or dash).",
    };
  }
  if (params.password.length < 4) {
    return {
      ok: false,
      error: "Password must be at least 4 characters long.",
    };
  }

  const users = await readUsers();
  if (users.some((u) => u.userId.toLowerCase() === normalizedId)) {
    return {
      ok: false,
      error: `User ID "${normalizedId}" is already taken. Choose a different ID.`,
    };
  }

  const now = new Date().toISOString();
  const record: AdminUserRecord = {
    userId: normalizedId,
    displayName: params.displayName.trim() || normalizedId,
    role: params.role,
    passwordHash: hashPassword(params.password),
    notes: `Personal operator workspace for ${params.displayName.trim() || normalizedId} (${normalizedId}).`,
    theme: "dark",
    activityLog: [
      {
        id: crypto.randomUUID(),
        action: `Created unique operator account (${normalizedId})`,
        at: now,
      },
    ],
    createdAt: now,
    lastLoginAt: now,
  };

  users.push(record);
  await writeUsers(users);
  return { ok: true, user: toPublicUser(record) };
}

export async function getAdminUserById(
  userId: string
): Promise<PublicAdminUser | null> {
  const users = await readUsers();
  const found = users.find((u) => u.userId.toLowerCase() === userId.toLowerCase());
  return found ? toPublicUser(found) : null;
}

export async function updateAdminUserWorkspace(params: {
  userId: string;
  notes?: string;
  theme?: "dark" | "light";
  activity?: { action: string; target?: string };
}): Promise<PublicAdminUser | null> {
  const users = await readUsers();
  const idx = users.findIndex(
    (u) => u.userId.toLowerCase() === params.userId.toLowerCase()
  );
  if (idx === -1) return null;

  const current = users[idx];
  const nextLog = params.activity
    ? [
        {
          id: crypto.randomUUID(),
          action: params.activity.action,
          target: params.activity.target,
          at: new Date().toISOString(),
        },
        ...current.activityLog,
      ].slice(0, 40)
    : current.activityLog;

  const updated: AdminUserRecord = {
    ...current,
    notes: params.notes !== undefined ? params.notes : current.notes,
    theme: params.theme !== undefined ? params.theme : current.theme,
    activityLog: nextLog,
  };

  users[idx] = updated;
  await writeUsers(users);
  return toPublicUser(updated);
}

export function createSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      userId,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { userId?: string; exp?: number };
    if (!parsed.userId || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed.userId;
  } catch {
    return null;
  }
}
