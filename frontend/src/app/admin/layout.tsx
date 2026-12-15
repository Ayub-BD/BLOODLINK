"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  Droplet, LayoutDashboard, Users, UserCog, FileText, Clock, History, LogOut, Bell,
} from "lucide-react";
import { useEffect, useState } from "react";
import { notificationApi } from "@/services/endpoints";
import type { Notification } from "@/types";

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/donors", label: "Donors", icon: Users },
  { href: "/admin/receivers", label: "Receivers", icon: UserCog },
  { href: "/admin/requests", label: "Blood Requests", icon: FileText },
  { href: "/admin/delayed-responses", label: "Delayed Responses", icon: Clock },
  { href: "/admin/activity-logs", label: "Activity Logs", icon: History },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Skip the layout chrome on the login page itself.
  const isLogin = pathname === "/admin/login";
  if (isLogin) return <>{children}</>;

  useEffect(() => {
    if (typeof window === "undefined") return;
    notificationApi.list(true).then(r => setNotifications(r.results.slice(0, 5)));
    const i = setInterval(() => notificationApi.list(true).then(r => setNotifications(r.results.slice(0, 5))), 30000);
    return () => clearInterval(i);
  }, []);

  return (
    <div className="min-h-screen bg-bg">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-slate-100 bg-brand-navy text-white lg:flex">
        <Link href="/admin/dashboard" className="flex h-16 items-center gap-2 border-b border-white/10 px-6 font-display font-bold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-red">
            <Droplet className="h-4 w-4" />
          </span>
          BloodLink Admin
        </Link>
        <nav className="flex-1 p-3">
          {NAV.map(item => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`mb-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active ? "bg-brand-red text-white shadow-soft" : "text-white/70 hover:bg-white/10"
                }`}
              >
                <item.icon className="h-4 w-4" /> {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-3">
          <button onClick={() => logout()} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/70 hover:bg-white/10">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-100 bg-white/80 px-4 backdrop-blur-md sm:px-6">
          <div>
            <p className="text-xs text-slate-500">Admin</p>
            <p className="font-display font-semibold text-brand-navy">{user?.full_name || user?.email}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Bell className="h-5 w-5 text-slate-500" />
              {notifications.length > 0 && (
                <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-brand-red text-[10px] text-white">
                  {notifications.length}
                </span>
              )}
            </div>
            <Link href="/django-admin/" target="_blank" className="btn-ghost text-xs">
              Django admin
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
