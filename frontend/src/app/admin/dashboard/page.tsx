"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  Users, UserCog, FileText, Activity, CheckCircle2, XCircle, Droplet,
  HeartHandshake, Clock,
} from "lucide-react";
import { adminApi } from "@/services/endpoints";
import type { DashboardStats } from "@/types";
import ProtectedRoute from "@/components/ProtectedRoute";

const PIE_COLORS = ["#E63946", "#F59E0B", "#2563EB", "#16A34A", "#9333EA", "#0891B2", "#DC2626", "#475569"];

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute role="admin">
      <Inner />
    </ProtectedRoute>
  );
}

function Inner() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.dashboard().then(setStats).catch(() => setStats(null)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-500">Loading dashboard…</div>;
  if (!stats) return <div className="card text-sm text-danger">Could not load live database stats.</div>;

  const bgData = stats.donors_by_blood_group.map(d => ({ name: d.blood_group, value: d.count }));
  const reqByEmergency = stats.requests_by_emergency.map(d => ({ name: d.emergency_level, count: d.count }));
  const reqByBg = stats.requests_by_blood_group.map(d => ({ name: d.required_blood_group, count: d.count }));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-brand-navy">Dashboard Overview</h2>
        <p className="text-sm text-slate-500">Live database statistics — refreshed from /api/admin/dashboard/.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Donors" value={stats.donors_total} icon={Users} color="from-brand-red to-brand-coral" />
        <StatCard label="Total Receivers" value={stats.receivers_total} icon={UserCog} color="from-blue-500 to-blue-600" />
        <StatCard label="Total Requests" value={stats.requests_total} icon={FileText} color="from-amber-500 to-orange-500" />
        <StatCard label="Active Requests" value={stats.active_requests} icon={Activity} color="from-purple-500 to-fuchsia-500" />
        <StatCard label="Critical" value={stats.critical_requests} icon={Droplet} color="from-red-600 to-rose-600" />
        <StatCard label="Fulfilled" value={stats.fulfilled_requests} icon={CheckCircle2} color="from-emerald-500 to-green-600" />
        <StatCard label="Cancelled" value={stats.cancelled_requests} icon={XCircle} color="from-slate-500 to-slate-600" />
        <StatCard label="Total Donations" value={stats.total_donations} icon={HeartHandshake} color="from-pink-500 to-rose-500" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Successful Matches" value={stats.successful_matches} icon={CheckCircle2} color="from-emerald-500 to-teal-600" />
        <StatCard label="Available Donors" value={stats.available_donors} icon={Activity} color="from-green-500 to-emerald-600" />
        <StatCard label="Unavailable Donors" value={stats.unavailable_donors} icon={Clock} color="from-slate-500 to-slate-700" />
        <StatCard
          label="Avg Response (hrs)"
          value={stats.avg_donor_response_hours ?? "—"}
          icon={Clock}
          color="from-amber-500 to-orange-600"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Donors by Blood Group">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={bgData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#E63946" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Requests by Emergency Level">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={reqByEmergency}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#F59E0B" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Requests by Blood Group">
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie data={reqByBg} dataKey="count" nameKey="name" outerRadius={90} label>
              {reqByBg.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
            </Pie>
            <Legend />
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${color} p-5 text-white shadow-soft`}
    >
      <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/10 blur-xl" />
      <div className="relative flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-white/80">{label}</span>
        <Icon className="h-5 w-5 text-white/85" />
      </div>
      <div className="relative mt-2 font-display text-3xl font-bold">{value}</div>
    </motion.div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card">
      <h3 className="font-display font-semibold text-brand-navy">{title}</h3>
      <div className="mt-4">{children}</div>
    </div>
  );
}
