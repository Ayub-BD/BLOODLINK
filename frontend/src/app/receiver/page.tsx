"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  FilePlus2, Activity, CheckCircle2, XCircle, Clock, ArrowRight,
} from "lucide-react";
import { requestApi } from "@/services/endpoints";
import type { BloodRequest } from "@/types";
import { EmergencyBadge, StatusBadge } from "@/components/ui/Badges";
import { formatDate, timeAgo } from "@/lib/utils";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function ReceiverOverviewPage() {
  return (
    <ProtectedRoute role="receiver">
      <Inner />
    </ProtectedRoute>
  );
}

function Inner() {
  const [rows, setRows] = useState<BloodRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    requestApi.list().then(r => setRows(r.results || [])).catch(() => setRows([])).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-500">Loading dashboard…</div>;

  const active = rows.filter(r => r.status === "pending");
  const fulfilled = rows.filter(r => r.status === "fulfilled");
  const cancelled = rows.filter(r => r.status === "cancelled");
  const critical = rows.filter(r => r.emergency_level === "critical");

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="My Blood Requests" value={rows.length} icon={FilePlus2} />
        <StatCard label="Active Requests" value={active.length} icon={Clock} />
        <StatCard label="Fulfilled" value={fulfilled.length} icon={CheckCircle2} color="text-success" />
        <StatCard label="Critical" value={critical.length} icon={Activity} color="text-danger" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-red to-brand-red-deep p-6 text-white shadow-glow"
      >
        <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <h3 className="font-display text-xl font-bold">Need blood right now?</h3>
        <p className="mt-1 text-white/85 text-sm">
          Create a blood request and our smart matching engine returns ranked compatible donors instantly.
        </p>
        <Link href="/receiver/new-request" className="btn mt-4 bg-white text-brand-red hover:bg-brand-pink">
          <FilePlus2 className="h-4 w-4" /> Create a Blood Request <ArrowRight className="h-4 w-4" />
        </Link>
      </motion.div>

      <div>
        <h3 className="font-display text-lg font-semibold text-brand-navy">Recent Activity</h3>
        {rows.length === 0 ? (
          <div className="card mt-4 text-center py-12">
            <Activity className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-4 text-sm text-slate-500">No requests yet.</p>
          </div>
        ) : (
          <div className="mt-4 grid gap-3">
            {rows.slice(0, 6).map(r => (
              <Link key={r.id} href={`/receiver/requests?focus=${r.id}`}
                    className="card flex items-center justify-between hover:border-brand-red/30 transition">
                <div className="flex items-center gap-4">
                  <div>
                    <div className="font-display font-semibold text-brand-navy">{r.patient_name}</div>
                    <div className="text-xs text-slate-500 font-mono">{r.request_id}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="chip-red">{r.required_blood_group}</span>
                  <EmergencyBadge level={r.emergency_level} />
                  <StatusBadge status={r.status} />
                  <span className="text-xs text-slate-400">{timeAgo(r.created_at)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color }: any) {
  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-slate-500">{label}</span>
        <Icon className="h-4 w-4 text-brand-red" />
      </div>
      <div className={`mt-2 font-display text-2xl font-bold ${color || "text-brand-navy"}`}>{value}</div>
    </div>
  );
}
