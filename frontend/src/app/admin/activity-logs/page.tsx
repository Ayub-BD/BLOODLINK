"use client";
import { useEffect, useState } from "react";
import { adminApi } from "@/services/endpoints";
import type { AdminActivityLog } from "@/types";
import { formatDateTime } from "@/lib/utils";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function ActivityLogsPage() {
  return (
    <ProtectedRoute role="admin">
      <Inner />
    </ProtectedRoute>
  );
}

function Inner() {
  const [rows, setRows] = useState<AdminActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.activityLogs().then(r => setRows(r.results || [])).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-500">Loading…</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-brand-navy">Admin Activity Logs</h2>
        <p className="text-sm text-slate-500">Most recent 200 entries.</p>
      </div>

      {rows.length === 0 ? (
        <div className="card text-center py-12 text-sm text-slate-500">No activity logged yet.</div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">When</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Request</th>
                  <th className="px-4 py-3">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(r => (
                  <tr key={r.id} className="hover:bg-brand-pink/30">
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(r.created_at)}</td>
                    <td className="px-4 py-3 text-slate-700">{r.actor || "—"}</td>
                    <td className="px-4 py-3"><span className="chip-blue">{r.action}</span></td>
                    <td className="px-4 py-3 text-slate-600">{r.target_user || "—"}</td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-500">{r.related_request || "—"}</td>
                    <td className="px-4 py-3 text-slate-600">{r.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
