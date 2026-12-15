"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Droplet } from "lucide-react";

export default function ProtectedRoute({
  children,
  role,
}: {
  children: React.ReactNode;
  role?: "donor" | "receiver" | "admin";
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(role === "admin" ? "/admin/login" : "/login");
      return;
    }
    if (role) {
      const isAdminUser = user.is_staff || user.is_superuser || user.role === "admin";
      if (role === "admin" && !isAdminUser) {
        router.replace("/login");
        return;
      }
      if (role !== "admin" && user.role !== role && !isAdminUser) {
        if (user.role === "donor") router.replace("/donor");
        else if (user.role === "receiver") router.replace("/receiver");
        else if (isAdminUser) router.replace("/admin/dashboard");
        else router.replace("/");
      }
    }
  }, [user, loading, role, router]);

  if (loading || !user) {
    return (
      <div className="grid min-h-screen place-items-center bg-bg">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <Droplet className="h-10 w-10 animate-pulse text-brand-red" />
          <p className="text-sm">Loading…</p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
