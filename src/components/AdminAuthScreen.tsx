"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
} from "lucide-react";
import type { AdminRole, PublicAdminUser, TeamMemberSummary } from "@/lib/admin-auth";

interface Props {
  onSuccess: (user: PublicAdminUser, team: TeamMemberSummary[]) => void;
}

export function AdminAuthScreen({ onSuccess }: Props) {
  const [mode, setMode] = React.useState<"login" | "register">("login");
  const [userId, setUserId] = React.useState("");
  const [displayName, setDisplayName] = React.useState("");
  const [role, setRole] = React.useState<AdminRole>("Operator");
  const [password, setPassword] = React.useState("");
  const [showPass, setShowPass] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login"
            ? { mode: "login", userId, password }
            : { mode: "register", userId, displayName, role, password }
        ),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }
      onSuccess(data.user, data.team || []);
    } catch {
      setError("Network error while connecting to Admin Auth.");
    } finally {
      setBusy(false);
    }
  }

  function fillDefaultAdmin() {
    setMode("login");
    setUserId("admin");
    setPassword("orox2026");
    setError(null);
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#08090D] px-4 py-10 text-[#F3F4F8]">
      {/* Ambient backdrop */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-40 -left-32 h-96 w-96 rounded-full bg-[#26E0C7]/10 blur-[120px]" />
        <div className="absolute -bottom-40 -right-32 h-96 w-96 rounded-full bg-[#FF5B2E]/10 blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 grid w-full max-w-4xl overflow-hidden rounded-3xl border border-white/10 bg-[#10121A]/95 shadow-[0_32px_90px_rgba(0,0,0,0.65)] backdrop-blur-xl md:grid-cols-[1.05fr_1fr]"
      >
        {/* Left Branding & Capabilities Column */}
        <div className="flex flex-col justify-between border-b border-white/10 bg-gradient-to-br from-[#141826] via-[#10121A] to-[#0B0D14] p-8 md:border-b-0 md:border-r">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-12 items-center justify-center rounded-xl bg-[#F3F4F8] p-1 shadow-[0_6px_20px_rgba(38,224,199,0.25)]">
                <div className="flex h-full w-full items-center justify-center gap-1.5 rounded-lg bg-[#08090D]">
                  <span className="h-2.5 w-1 rounded-full bg-[#26E0C7] shadow-[0_0_8px_#26E0C7] robot-eye-blink" />
                  <span className="h-2.5 w-1 rounded-full bg-[#26E0C7] shadow-[0_0_8px_#26E0C7] robot-eye-blink" />
                </div>
              </div>
              <div>
                <p className="font-heading text-lg font-bold tracking-tight">
                  ORoX Admin
                </p>
                <p className="font-mono text-[11px] uppercase tracking-widest text-[#26E0C7]">
                  Operations Console
                </p>
              </div>
            </div>

            <h1 className="mt-8 font-heading text-2xl font-semibold leading-snug text-white">
              Maintain your ORoX storefront from one command center.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#8A90A6]">
              Connected directly to{" "}
              <a
                href="https://orox-website.vercel.app"
                target="_blank"
                rel="noreferrer"
                className="text-[#26E0C7] underline underline-offset-4 hover:text-white"
              >
                orox-website.vercel.app
              </a>{" "}
              for live order fulfillment, waitlist, gallery moderation, and site
              configuration.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#26E0C7]" />
              <div>
                <p className="text-xs font-semibold text-white">
                  Isolated Per-ID Workspaces
                </p>
                <p className="mt-0.5 text-[11px] text-[#8A90A6]">
                  Every User ID has its own salted credentials, role, private
                  notes, and personal activity audit log.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5B2E]" />
              <div>
                <p className="text-xs font-semibold text-white">
                  Full Live Website Bridge
                </p>
                <p className="mt-0.5 text-[11px] text-[#8A90A6]">
                  Manage pre-orders, customer inquiries, accounts, and live
                  announcements in real time.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Auth Form Column */}
        <div className="p-8">
          <div className="grid grid-cols-2 rounded-xl border border-white/10 bg-[#08090D] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                mode === "login"
                  ? "bg-[#161925] text-white shadow-sm"
                  : "text-[#8A90A6] hover:text-white"
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>Sign In (ID)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                mode === "register"
                  ? "bg-[#161925] text-white shadow-sm"
                  : "text-[#8A90A6] hover:text-white"
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Create New ID</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#8A90A6]">
                Operator User ID
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A90A6]" />
                <input
                  type="text"
                  required
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder={mode === "login" ? "e.g. admin or safin01" : "Choose unique ID (e.g. safin01)"}
                  className="w-full rounded-xl border border-white/10 bg-[#08090D] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-[#555B70] outline-none focus:border-[#26E0C7]/60 focus:ring-2 focus:ring-[#26E0C7]/15"
                />
              </div>
            </div>

            <AnimatePresence initial={false}>
              {mode === "register" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-4 overflow-hidden"
                >
                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#8A90A6]">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Shahariar Safin"
                      className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3.5 py-2.5 text-sm text-white placeholder:text-[#555B70] outline-none focus:border-[#26E0C7]/60 focus:ring-2 focus:ring-[#26E0C7]/15"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#8A90A6]">
                      Workspace Role
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as AdminRole)}
                      className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#26E0C7]/60"
                    >
                      <option value="Operator">Operator</option>
                      <option value="Manager">Manager</option>
                      <option value="Support">Support</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#8A90A6]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A90A6]" />
                <input
                  type={showPass ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-xl border border-white/10 bg-[#08090D] py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-[#555B70] outline-none focus:border-[#26E0C7]/60 focus:ring-2 focus:ring-[#26E0C7]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A90A6] hover:text-white cursor-pointer"
                >
                  {showPass ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF5B2E] to-[#e9471b] py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(255,91,46,0.3)] hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer"
            >
              <span>
                {busy
                  ? "Authenticating..."
                  : mode === "login"
                  ? "Sign In to Console"
                  : "Create Account & Enter"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-xs">
            <span className="text-[#8A90A6]">
              Default ID: <code className="text-white">admin</code> /{" "}
              <code className="text-white">orox2026</code>
            </span>
            <button
              type="button"
              onClick={fillDefaultAdmin}
              className="font-semibold text-[#26E0C7] hover:underline cursor-pointer"
            >
              Quick Fill
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
