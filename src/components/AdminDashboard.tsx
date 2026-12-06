"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Activity,
  Bot,
  CheckCircle2,
  Download,
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquare,
  Moon,
  Package,
  RefreshCw,
  Search,
  Send,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  Trash2,
  UserCheck,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import type { PublicAdminUser, TeamMemberSummary } from "@/lib/admin-auth";

type TabKey =
  | "overview"
  | "orders"
  | "waitlist"
  | "contacts"
  | "users"
  | "gallery"
  | "controls"
  | "workspace";

interface BridgeData {
  connected: boolean;
  siteUrl: string;
  latencyMs?: number;
  error?: string;
  stats?: {
    orders: number;
    waitlist: number;
    contacts: number;
    accounts: number;
    gallery: number;
  };
  orders: Array<{
    orderId: string;
    status?: string;
    subtotalUsd: number;
    createdAt: string;
    account?: { name?: string; email?: string; phone?: string; provider?: string };
    shipping?: {
      name?: string;
      address?: string;
      city?: string;
      postalCode?: string;
      country?: string;
    };
    items?: Array<{ colorIndex: number; qty: number }>;
  }>;
  waitlist: Array<{
    id: string;
    email: string;
    name?: string;
    country?: string;
    useCase?: string;
    createdAt: string;
  }>;
  contacts: Array<{
    id: string;
    name: string;
    email: string;
    subject?: string;
    message: string;
    createdAt: string;
  }>;
  accounts: Array<{
    id: string;
    provider: string;
    name: string;
    email?: string;
    phone?: string;
    createdAt?: string;
  }>;
  gallery: Array<{
    id: string;
    name: string;
    rating: number;
    review: string;
    imageUrl: string;
    colorway?: string;
    createdAt: string;
  }>;
  siteConfig: {
    preorderOpen: boolean;
    maintenanceMode: boolean;
    announcement: string;
    priceUsd: number;
    priceBdt: number;
  };
}

interface Props {
  initialUser: PublicAdminUser;
  initialTeam: TeamMemberSummary[];
  onLogout: () => void;
}

const COLOR_NAMES = ["Space Black", "Cloud Cream", "Signal Orange", "Mint"];

export function AdminDashboard({ initialUser, initialTeam, onLogout }: Props) {
  const [user, setUser] = React.useState<PublicAdminUser>(initialUser);
  const [team, setTeam] = React.useState<TeamMemberSummary[]>(initialTeam);
  const [tab, setTab] = React.useState<TabKey>("overview");
  const [search, setSearch] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [toast, setToast] = React.useState<string | null>(null);
  const [theme, setTheme] = React.useState<"dark" | "light">(initialUser.theme || "dark");

  const [bridge, setBridge] = React.useState<BridgeData>({
    connected: false,
    siteUrl: "https://orox-website.vercel.app",
    orders: [],
    waitlist: [],
    contacts: [],
    accounts: [],
    gallery: [],
    siteConfig: {
      preorderOpen: true,
      maintenanceMode: false,
      announcement: "Batch 01 pre-orders open · Ships worldwide",
      priceUsd: 99,
      priceBdt: 11900,
    },
  });

  // Site controls form state
  const [configDraft, setConfigDraft] = React.useState(bridge.siteConfig);
  const [notesDraft, setNotesDraft] = React.useState(initialUser.notes);
  const [chatTestInput, setChatTestInput] = React.useState("What is the price of ORoX?");
  const [chatTestReply, setChatTestReply] = React.useState<string | null>(null);
  const [chatTesting, setChatTesting] = React.useState(false);

  React.useEffect(() => {
    document.documentElement.classList.toggle("light", theme === "light");
  }, [theme]);

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  }

  const refreshBridge = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/bridge", { cache: "no-store" });
      const data = (await res.json()) as BridgeData;
      if (res.ok && data.connected) {
        setBridge(data);
        setConfigDraft(data.siteConfig);
      } else {
        setBridge((prev) => ({
          ...prev,
          connected: false,
          siteUrl: data.siteUrl || prev.siteUrl,
          error: data.error || "Unable to reach main ORoX website",
        }));
      }
    } catch {
      setBridge((prev) => ({
        ...prev,
        connected: false,
        error: "Network error reaching bridge API",
      }));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    refreshBridge();
  }, [refreshBridge]);

  async function runBridgeAction(payload: Record<string, unknown>, successMessage: string) {
    try {
      const res = await fetch("/api/bridge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data.error || "Action failed");
        return;
      }
      if (data.user) setUser(data.user);
      notify(successMessage);
      await refreshBridge();
    } catch {
      notify("Network error performing action");
    }
  }

  async function savePersonalNotes() {
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "update_workspace", notes: notesDraft, theme }),
    });
    const data = await res.json();
    if (res.ok && data.user) {
      setUser(data.user);
      notify(`Saved private workspace for ID "${user.userId}"`);
    }
  }

  async function handleThemeToggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "update_workspace", theme: next }),
    });
  }

  async function handleLogout() {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "logout" }),
    });
    onLogout();
  }

  async function testChatbot() {
    if (!chatTestInput.trim() || chatTesting) return;
    setChatTesting(true);
    setChatTestReply(null);
    try {
      const res = await fetch("/api/bridge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_chatbot",
          chatMessage: chatTestInput.trim(),
        }),
      });
      const data = await res.json();
      setChatTestReply(
        data.chat?.reply || data.error || "No response from chatbot."
      );
      const authRes = await fetch("/api/auth");
      const authData = await authRes.json();
      if (authData.user) setUser(authData.user);
      if (authData.team) setTeam(authData.team);
    } finally {
      setChatTesting(false);
    }
  }

  function exportWaitlistCsv() {
    const rows = [
      ["Name", "Email", "Country", "Use Case", "Created At"],
      ...bridge.waitlist.map((w) => [
        w.name || "",
        w.email,
        w.country || "",
        w.useCase || "",
        w.createdAt,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orox-waitlist-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported waitlist CSV");
  }

  const q = search.trim().toLowerCase();
  const filteredOrders = bridge.orders.filter(
    (o) =>
      !q ||
      o.orderId.toLowerCase().includes(q) ||
      (o.account?.name || "").toLowerCase().includes(q) ||
      (o.shipping?.city || "").toLowerCase().includes(q)
  );
  const filteredWaitlist = bridge.waitlist.filter(
    (w) =>
      !q ||
      w.email.toLowerCase().includes(q) ||
      (w.name || "").toLowerCase().includes(q) ||
      (w.country || "").toLowerCase().includes(q)
  );
  const filteredContacts = bridge.contacts.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.message.toLowerCase().includes(q)
  );
  const filteredAccounts = bridge.accounts.filter(
    (a) =>
      !q ||
      a.name.toLowerCase().includes(q) ||
      (a.email || "").toLowerCase().includes(q) ||
      (a.phone || "").toLowerCase().includes(q)
  );

  const totalRevenueUsd = bridge.orders.reduce(
    (sum, o) => sum + (Number(o.subtotalUsd) || 0),
    0
  );
  const totalRevenueBdt = totalRevenueUsd * Math.round((bridge.siteConfig.priceBdt || 11900) / (bridge.siteConfig.priceUsd || 99));

  const navItems: Array<{ key: TabKey; label: string; icon: React.ReactNode; badge?: number }> = [
    { key: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { key: "orders", label: "Pre-Orders", icon: <ShoppingBag className="h-4 w-4" />, badge: bridge.orders.length },
    { key: "waitlist", label: "Waitlist", icon: <Mail className="h-4 w-4" />, badge: bridge.waitlist.length },
    { key: "contacts", label: "Inquiries", icon: <MessageSquare className="h-4 w-4" />, badge: bridge.contacts.length },
    { key: "users", label: "Website Users", icon: <Users className="h-4 w-4" />, badge: bridge.accounts.length },
    { key: "gallery", label: "Gallery", icon: <ImageIcon className="h-4 w-4" />, badge: bridge.gallery.length },
    { key: "controls", label: "Site Controls", icon: <Settings className="h-4 w-4" /> },
    { key: "workspace", label: `ID: ${user.userId}`, icon: <Shield className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen flex bg-[var(--bg)] text-[var(--text)]">
      {/* Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between border-r border-[var(--border)] bg-[var(--surface)] p-4">
        <div>
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="flex h-9 w-10 items-center justify-center rounded-xl bg-[#F3F4F8] p-1 shadow">
              <div className="flex h-full w-full items-center justify-center gap-1 rounded-md bg-[#08090D]">
                <span className="h-2 w-1 rounded-full bg-[#26E0C7] robot-eye-blink" />
                <span className="h-2 w-1 rounded-full bg-[#26E0C7] robot-eye-blink" />
              </div>
            </div>
            <div>
              <p className="font-heading text-sm font-bold tracking-tight">ORoX Admin</p>
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#26E0C7]">
                Command Center
              </p>
            </div>
          </div>

          <nav className="mt-6 space-y-1">
            {navItems.map((item) => {
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? "bg-[#26E0C7]/12 text-[#26E0C7] border border-[#26E0C7]/25"
                      : "text-[var(--muted)] hover:bg-white/[0.04] hover:text-[var(--text)] border border-transparent"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[10px]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-[var(--border)] pt-4">
          <a
            href={bridge.siteUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-xs font-medium hover:border-[#26E0C7]/40 transition-colors"
          >
            <span>Open Live Website</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#26E0C7]" />
          </a>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">{user.displayName}</p>
                <p className="font-mono text-[10px] text-[#26E0C7]">
                  @{user.userId} · {user.role}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-red-500/10 hover:text-red-400 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)]/90 px-5 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="relative w-56 sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search orders, emails, users..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#26E0C7]/50"
              />
            </div>

            <div
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium ${
                bridge.connected
                  ? "border-[#26E0C7]/35 bg-[#26E0C7]/10 text-[#26E0C7]"
                  : "border-amber-500/35 bg-amber-500/10 text-amber-400"
              }`}
            >
              {bridge.connected ? (
                <>
                  <Wifi className="h-3 w-3" />
                  <span>Linked ({bridge.latencyMs ?? 0}ms)</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3" />
                  <span>Offline / Reconnecting</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={refreshBridge}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-medium hover:border-[#26E0C7]/40 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>
            <button
              type="button"
              onClick={handleThemeToggle}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-[#26E0C7]/40 cursor-pointer"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-2 text-xs text-red-400 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        {/* Mobile Nav */}
        <div className="flex lg:hidden gap-1.5 overflow-x-auto border-b border-[var(--border)] px-4 py-2">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                tab === item.key
                  ? "bg-[#26E0C7]/15 text-[#26E0C7]"
                  : "text-[var(--muted)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="admin-scroll flex-1 p-5 sm:p-7 space-y-6">
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-[#26E0C7]/40 bg-[#10121A] px-4 py-3 text-xs font-medium text-white shadow-2xl"
            >
              <CheckCircle2 className="h-4 w-4 text-[#26E0C7]" />
              <span>{toast}</span>
            </motion.div>
          )}

          {/* OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-[#26E0C7]">
                    Welcome back, {user.displayName} (@{user.userId})
                  </p>
                  <h1 className="mt-1 font-heading text-2xl font-bold">
                    ORoX Storefront Overview
                  </h1>
                </div>
                <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-[11px] text-[var(--muted)]">
                  Target: {bridge.siteUrl}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                {[
                  {
                    label: "Pre-Orders",
                    value: bridge.orders.length,
                    sub: `৳${totalRevenueBdt.toLocaleString()} BDT est.`,
                    icon: <ShoppingBag className="h-4 w-4 text-[#FF5B2E]" />,
                  },
                  {
                    label: "Waitlist Leads",
                    value: bridge.waitlist.length,
                    sub: "Early access emails",
                    icon: <Mail className="h-4 w-4 text-[#26E0C7]" />,
                  },
                  {
                    label: "Inquiries",
                    value: bridge.contacts.length,
                    sub: "Contact messages",
                    icon: <MessageSquare className="h-4 w-4 text-purple-400" />,
                  },
                  {
                    label: "Website Users",
                    value: bridge.accounts.length,
                    sub: "Google / Phone / Email",
                    icon: <Users className="h-4 w-4 text-emerald-400" />,
                  },
                  {
                    label: "Gallery Reviews",
                    value: bridge.gallery.length,
                    sub: "Customer setups",
                    icon: <ImageIcon className="h-4 w-4 text-amber-400" />,
                  },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[var(--muted)]">{card.label}</span>
                      {card.icon}
                    </div>
                    <p className="mt-3 font-heading text-2xl font-bold">{card.value}</p>
                    <p className="mt-1 text-[11px] text-[var(--muted)]">{card.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading text-base font-semibold">
                      Recent Pre-Orders
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab("orders")}
                      className="text-xs text-[#26E0C7] hover:underline cursor-pointer"
                    >
                      View all →
                    </button>
                  </div>
                  <div className="mt-4 space-y-2.5">
                    {bridge.orders.slice(0, 5).map((o) => (
                      <div
                        key={o.orderId}
                        className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-mono font-semibold">{o.orderId}</p>
                          <p className="text-[11px] text-[var(--muted)]">
                            {o.account?.name || "Customer"} · {o.shipping?.city || "—"}
                          </p>
                        </div>
                        <span className="rounded-full border border-[#26E0C7]/30 bg-[#26E0C7]/10 px-2.5 py-0.5 font-mono text-[10px] uppercase text-[#26E0C7]">
                          {o.status || "pending"}
                        </span>
                      </div>
                    ))}
                    {bridge.orders.length === 0 && (
                      <p className="py-6 text-center text-xs text-[var(--muted)]">
                        No pre-orders recorded yet on the connected instance.
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading text-base font-semibold">
                      Your Recent Activity (@{user.userId})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab("workspace")}
                      className="text-xs text-[#26E0C7] hover:underline cursor-pointer"
                    >
                      Workspace →
                    </button>
                  </div>
                  <div className="mt-4 space-y-2.5">
                    {user.activityLog.slice(0, 5).map((act) => (
                      <div
                        key={act.id}
                        className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <Activity className="h-3.5 w-3.5 text-[#FF5B2E]" />
                          <div>
                            <p className="font-medium">{act.action}</p>
                            {act.target && (
                              <p className="text-[11px] text-[var(--muted)]">{act.target}</p>
                            )}
                          </div>
                        </div>
                        <span className="font-mono text-[10px] text-[var(--muted)]">
                          {new Date(act.at).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ORDERS */}
          {tab === "orders" && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <h2 className="font-heading text-lg font-semibold">Pre-Orders Management</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] font-mono text-[10px] uppercase text-[var(--muted)]">
                      <th className="py-3 pr-4">Order ID</th>
                      <th className="py-3 pr-4">Customer</th>
                      <th className="py-3 pr-4">Items</th>
                      <th className="py-3 pr-4">Shipping</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {filteredOrders.map((o) => (
                      <tr key={o.orderId}>
                        <td className="py-3 pr-4 font-mono font-semibold">{o.orderId}</td>
                        <td className="py-3 pr-4">
                          <p className="font-medium">{o.account?.name || "—"}</p>
                          <p className="text-[11px] text-[var(--muted)]">
                            {o.account?.email || o.account?.phone || "—"}
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          {(o.items || [])
                            .map((i) => `${COLOR_NAMES[i.colorIndex] || "ORoX"} x${i.qty}`)
                            .join(", ")}
                        </td>
                        <td className="py-3 pr-4 text-[var(--muted)]">
                          {o.shipping?.city}, {o.shipping?.country}
                        </td>
                        <td className="py-3 pr-4">
                          <select
                            value={o.status || "pending"}
                            onChange={(e) =>
                              runBridgeAction(
                                {
                                  action: "update_order_status",
                                  id: o.orderId,
                                  status: e.target.value,
                                },
                                `Updated ${o.orderId} to ${e.target.value}`
                              )
                            }
                            className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-xs outline-none"
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="shipped">Shipped</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              runBridgeAction(
                                { action: "delete_order", id: o.orderId },
                                `Removed order ${o.orderId}`
                              )
                            }
                            className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-red-500/10 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredOrders.length === 0 && (
                  <p className="py-8 text-center text-xs text-[var(--muted)]">
                    No matching orders found.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* WAITLIST */}
          {tab === "waitlist" && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-semibold">Early-Access Waitlist</h2>
                <button
                  type="button"
                  onClick={exportWaitlistCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#26E0C7]/35 bg-[#26E0C7]/10 px-3 py-1.5 text-xs font-medium text-[#26E0C7] hover:bg-[#26E0C7]/20 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
              <div className="mt-4 space-y-2.5">
                {filteredWaitlist.map((w) => (
                  <div
                    key={w.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold">{w.email}</p>
                      <p className="text-[11px] text-[var(--muted)]">
                        {w.name || "Subscriber"} · {w.country || "Global"} · {w.useCase || "General"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runBridgeAction(
                          { action: "delete_waitlist", id: w.id },
                          `Removed ${w.email} from waitlist`
                        )
                      }
                      className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-red-500/10 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                {filteredWaitlist.length === 0 && (
                  <p className="py-8 text-center text-xs text-[var(--muted)]">
                    No waitlist entries found.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* CONTACTS */}
          {tab === "contacts" && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
              <h2 className="font-heading text-lg font-semibold">Customer Inquiries</h2>
              {filteredContacts.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4 text-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {c.name}{" "}
                        <span className="font-normal text-[#26E0C7]">({c.email})</span>
                      </p>
                      {c.subject && (
                        <p className="mt-0.5 font-medium text-[var(--muted)]">{c.subject}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runBridgeAction(
                          { action: "delete_contact", id: c.id },
                          "Deleted inquiry"
                        )
                      }
                      className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-red-500/10 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-2 leading-relaxed text-[var(--text)]">{c.message}</p>
                </div>
              ))}
              {filteredContacts.length === 0 && (
                <p className="py-8 text-center text-xs text-[var(--muted)]">
                  No contact messages found.
                </p>
              )}
            </div>
          )}

          {/* WEBSITE USERS */}
          {tab === "users" && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <h2 className="font-heading text-lg font-semibold">
                Registered Storefront Accounts
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] font-mono text-[10px] uppercase text-[var(--muted)]">
                      <th className="py-3 pr-4">Name</th>
                      <th className="py-3 pr-4">Provider</th>
                      <th className="py-3 pr-4">Email / Phone</th>
                      <th className="py-3">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {filteredAccounts.map((a) => (
                      <tr key={a.id}>
                        <td className="py-3 pr-4 font-medium">{a.name}</td>
                        <td className="py-3 pr-4">
                          <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 font-mono text-[10px] uppercase">
                            {a.provider}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-[var(--muted)]">
                          {a.email || a.phone || "—"}
                        </td>
                        <td className="py-3 font-mono text-[11px] text-[var(--muted)]">
                          {a.createdAt ? new Date(a.createdAt).toLocaleDateString() : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredAccounts.length === 0 && (
                  <p className="py-8 text-center text-xs text-[var(--muted)]">
                    No registered website users yet.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* GALLERY */}
          {tab === "gallery" && (
            <div className="space-y-4">
              <h2 className="font-heading text-lg font-semibold">
                Customer Gallery Moderation
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {bridge.gallery.map((g) => (
                  <div
                    key={g.id}
                    className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">{g.name}</p>
                        <span className="inline-flex items-center gap-1 text-xs text-amber-400">
                          <Star className="h-3.5 w-3.5 fill-amber-400" />
                          {g.rating}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
                        {g.review}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
                      <span className="font-mono text-[10px] text-[#26E0C7]">
                        {g.colorway || "ORoX v1"}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          runBridgeAction(
                            { action: "delete_gallery", id: g.id },
                            `Removed review by ${g.name}`
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs text-red-400 hover:underline cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SITE CONTROLS */}
          {tab === "controls" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#FF5B2E]" />
                  <h2 className="font-heading text-lg font-semibold">
                    Live Storefront Settings
                  </h2>
                </div>

                <label className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-xs cursor-pointer">
                  <span>Pre-Orders Open</span>
                  <input
                    type="checkbox"
                    checked={configDraft.preorderOpen}
                    onChange={(e) =>
                      setConfigDraft((c) => ({ ...c, preorderOpen: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#26E0C7]"
                  />
                </label>

                <label className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-xs cursor-pointer">
                  <span>Maintenance Mode Banner</span>
                  <input
                    type="checkbox"
                    checked={configDraft.maintenanceMode}
                    onChange={(e) =>
                      setConfigDraft((c) => ({ ...c, maintenanceMode: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#FF5B2E]"
                  />
                </label>

                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase text-[var(--muted)]">
                    Announcement Banner Text
                  </label>
                  <input
                    type="text"
                    value={configDraft.announcement}
                    onChange={(e) =>
                      setConfigDraft((c) => ({ ...c, announcement: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs outline-none focus:border-[#26E0C7]/50"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block font-mono text-[10px] uppercase text-[var(--muted)]">
                      Price (BDT ৳)
                    </label>
                    <input
                      type="number"
                      value={configDraft.priceBdt}
                      onChange={(e) =>
                        setConfigDraft((c) => ({
                          ...c,
                          priceBdt: Number(e.target.value) || 11900,
                        }))
                      }
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block font-mono text-[10px] uppercase text-[var(--muted)]">
                      Price (USD $)
                    </label>
                    <input
                      type="number"
                      value={configDraft.priceUsd}
                      onChange={(e) =>
                        setConfigDraft((c) => ({
                          ...c,
                          priceUsd: Number(e.target.value) || 99,
                        }))
                      }
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs outline-none"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    runBridgeAction(
                      { action: "update_site_config", config: configDraft },
                      "Synced site settings to orox-website"
                    )
                  }
                  className="w-full rounded-xl bg-gradient-to-r from-[#FF5B2E] to-[#e9471b] py-2.5 text-xs font-semibold text-white hover:brightness-110 cursor-pointer"
                >
                  Save & Push to Main Website
                </button>
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-[#26E0C7]" />
                  <h2 className="font-heading text-lg font-semibold">
                    Live ORoX Assistant Tester
                  </h2>
                </div>
                <p className="text-xs text-[var(--muted)]">
                  Send a live test prompt directly to{" "}
                  <code className="text-[#26E0C7]">{bridge.siteUrl}/api/chat</code>.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={chatTestInput}
                    onChange={(e) => setChatTestInput(e.target.value)}
                    className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs outline-none focus:border-[#26E0C7]/50"
                  />
                  <button
                    type="button"
                    onClick={testChatbot}
                    disabled={chatTesting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#26E0C7] px-4 py-2 text-xs font-semibold text-[#08090D] hover:brightness-110 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{chatTesting ? "..." : "Test"}</span>
                  </button>
                </div>
                {chatTestReply && (
                  <div className="rounded-xl border border-[#26E0C7]/25 bg-[#26E0C7]/5 p-4 text-xs leading-relaxed">
                    {chatTestReply}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ISOLATED PER-ID WORKSPACE */}
          {tab === "workspace" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-[#26E0C7]">
                      Isolated Operator Workspace
                    </p>
                    <h2 className="font-heading text-lg font-semibold">
                      {user.displayName} (@{user.userId})
                    </h2>
                  </div>
                  <span className="rounded-full border border-[#26E0C7]/35 bg-[#26E0C7]/10 px-3 py-1 font-mono text-[11px] text-[#26E0C7]">
                    {user.role}
                  </span>
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase text-[var(--muted)]">
                    Private Operator Notes (Only visible to @{user.userId})
                  </label>
                  <textarea
                    rows={6}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-xs leading-relaxed outline-none focus:border-[#26E0C7]/50"
                  />
                </div>
                <button
                  type="button"
                  onClick={savePersonalNotes}
                  className="rounded-xl bg-[#26E0C7] px-4 py-2.5 text-xs font-semibold text-[#08090D] hover:brightness-110 cursor-pointer"
                >
                  Save Private Notes
                </button>
              </div>

              <div className="space-y-6">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <h3 className="font-heading text-base font-semibold">
                    Admin ID Directory ({team.length})
                  </h3>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Each ID has its own separate login, notes, and audit history.
                  </p>
                  <div className="mt-4 space-y-2">
                    {team.map((m) => (
                      <div
                        key={m.userId}
                        className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <UserCheck className="h-3.5 w-3.5 text-[#26E0C7]" />
                          <div>
                            <p className="font-semibold">
                              {m.displayName}{" "}
                              {m.userId === user.userId && (
                                <span className="text-[#26E0C7]">(You)</span>
                              )}
                            </p>
                            <p className="font-mono text-[10px] text-[var(--muted)]">
                              ID: {m.userId} · {m.role}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-[10px] text-[var(--muted)]">
                          {new Date(m.lastLoginAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <h3 className="font-heading text-base font-semibold">
                    Personal Audit Log (@{user.userId})
                  </h3>
                  <div className="mt-3 max-h-56 space-y-2 overflow-y-auto admin-scroll">
                    {user.activityLog.map((act) => (
                      <div
                        key={act.id}
                        className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[11px]"
                      >
                        <span>{act.action}</span>
                        <span className="font-mono text-[10px] text-[var(--muted)]">
                          {new Date(act.at).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
