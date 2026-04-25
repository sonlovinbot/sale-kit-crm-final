"use client";

import React, { type ReactNode, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, UserSearch, Brain, Settings, PlusCircle, Bell, HelpCircle, Zap, LogOut } from "lucide-react";
import { useLeadModal } from "@/contexts/LeadContext";
import { ProfileProvider } from "@/contexts/ProfileContext";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import AddLeadModal from "./AddLeadModal";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Lead", icon: UserSearch, path: "/leads" },
  { label: "Sale Guru AI", icon: Brain, path: "/sale-guru" },
  { label: "Cài đặt", icon: Settings, path: "#" },
];

const topNavItems = [
  { label: "Dashboard", path: "/dashboard" },
  { label: "Lead", path: "/leads" },
  { label: "Phân tích", path: "#" },
];

const getRoleLabel = (role: ProfileRow["role"]) => {
  return role === "leader" ? "Leader" : "Sales";
};

const getInitials = (fullName: string) => {
  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return initials || "?";
};

const AppLayout = ({ children, profile }: { children: ReactNode; profile: ProfileRow }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { openModal } = useLeadModal();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);

    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      setIsSigningOut(false);
      return;
    }

    router.replace("/login");
  };

  return (
    <ProfileProvider profile={profile}>
    <div className="flex min-h-screen bg-surface text-on-surface">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col h-screen w-64 fixed left-0 top-0 bg-surface-container-low custom-shadow z-50">
        {/* Logo */}
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg signature-gradient flex items-center justify-center shadow-lg">
            <Zap className="w-5 h-5 text-primary-foreground fill-current" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-navy leading-none font-headline">SaleKit</h1>
            <p className="text-[10px] font-bold uppercase tracking-widest text-outline">Không gian làm việc linh hoạt</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-4 space-y-1 mt-4">
          {navItems.map((item) => {
            const isActive = pathname === item.path;
            return (
              <button
                key={item.label}
                onClick={() => router.push(item.path)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-left ${
                  isActive
                    ? "bg-surface-container-lowest text-primary-container font-bold shadow-sm"
                    : "text-navy/70 hover:bg-surface-container"
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span className="font-body text-base">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Add Lead button */}
        <div className="p-4">
          <button
            onClick={() => openModal()}
            className="w-full signature-gradient text-primary-foreground font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 shadow-lg hover:opacity-90 transition-opacity"
          >
            <PlusCircle className="w-5 h-5" />
            <span>Thêm Lead</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 md:ml-64 flex flex-col min-w-0">
        {/* Top nav */}
        <header className="sticky top-0 z-40 w-full px-6 py-3 bg-surface/80 backdrop-blur-md flex justify-between items-center border-b border-outline-variant/20">
          <div className="hidden lg:flex items-center gap-6">
            {topNavItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <button
                  key={item.label}
                  onClick={() => router.push(item.path)}
                  className={`font-headline text-sm font-semibold transition-colors ${
                    isActive
                      ? "text-primary-container border-b-2 border-primary-container pb-1"
                      : "text-navy hover:text-primary-container"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-4">
            <button className="p-2 text-on-surface-variant hover:bg-surface-container transition-colors rounded-full relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full border-2 border-surface" />
            </button>
            <button className="p-2 text-on-surface-variant hover:bg-surface-container transition-colors rounded-full">
              <HelpCircle className="w-5 h-5" />
            </button>
            <div className="h-8 w-px bg-outline-variant/20 mx-2" />
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-on-surface">{profile.full_name}</p>
                <p className="text-[10px] text-on-surface-variant">{getRoleLabel(profile.role)}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center text-primary-foreground font-bold text-sm">
                {getInitials(profile.full_name)}
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={isSigningOut}
                aria-label="Đăng xuất"
                className="p-2 text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors rounded-full disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="p-6 md:p-10 flex-1">{children}</main>
      </div>

      <AddLeadModal profile={profile} />
    </div>
    </ProfileProvider>
  );
};

export default AppLayout;
