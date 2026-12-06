"use client";

import * as React from "react";
import { AdminAuthScreen } from "@/components/AdminAuthScreen";
import { AdminDashboard } from "@/components/AdminDashboard";
import type { PublicAdminUser, TeamMemberSummary } from "@/lib/admin-auth";

export default function HomePage() {
  const [checking, setChecking] = React.useState(true);
  const [user, setUser] = React.useState<PublicAdminUser | null>(null);
  const [team, setTeam] = React.useState<TeamMemberSummary[]>([]);

  React.useEffect(() => {
    fetch("/api/auth", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (data.authenticated && data.user) {
          setUser(data.user);
          setTeam(data.team || []);
        }
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#08090D] text-[#8A90A6] text-xs font-mono">
        Initializing ORoX Admin Console...
      </div>
    );
  }

  if (!user) {
    return (
      <AdminAuthScreen
        onSuccess={(loggedInUser, teamList) => {
          setUser(loggedInUser);
          setTeam(teamList);
        }}
      />
    );
  }

  return (
    <AdminDashboard
      initialUser={user}
      initialTeam={team}
      onLogout={() => {
        setUser(null);
        setTeam([]);
      }}
    />
  );
}
