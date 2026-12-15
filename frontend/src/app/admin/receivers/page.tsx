"use client";
import { useEffect, useState } from "react";
import { Mail, Phone, UserCog } from "lucide-react";
import { adminApi } from "@/services/endpoints";
import type { ReceiverProfile } from "@/types";
import { formatDate } from "@/lib/utils";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function AdminReceiversPage() {
  return (
    <ProtectedRoute role="admin">
      <Inner />
    </ProtectedRoute>
  );
}

function Inner() {
  const [rows, setRows] = useState<ReceiverProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);

  useEffect(() => {
    setLoading(true);
    adminApi.receivers({ page }).then(r => {
      setRows(r.results || []);
      setCount(r.count || 0);
    }).finally(() => setLoading(false));
  }, [page]);

  if (loading) return <div className="text-sm text-slate-500">Loading receivers…</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-brand-navy">Receiver Management</h2>
        <p className="text-sm text-slate-500">{count} receivers.</p>
      </div>

      {rows.length === 0 ? (
        <div className="card text-center py-12 text-sm text-slate-500">No receivers yet.</div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Receiver</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Address</th>
                  <th className="px-4 py-3">Member Since</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(r => (
                  <tr key={r.id} className="hover:bg-brand-pink/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="grid h-8 w-8 place-items-center rounded-full bg-blue-50 text-blue-600">
                          <UserCog className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="font-medium text-brand-navy">{r.user.full_name || "—"}</div>
                          <div className="text-xs text-slate-500">{r.user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div className="flex items-center gap-1"><Mail className="h-3 w-3" /> {r.user.email}</div>
                      <div className="mt-1 flex items-center gap-1"><Phone className="h-3 w-3" /> {r.user.phone || "—"}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{r.address || "—"}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Page {page}</span>
        <div className="flex gap-2">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-ghost text-xs">Prev</button>
          <button disabled={rows.length < 20} onClick={() => setPage(p => p + 1)} className="btn-ghost text-xs">Next</button>
        </div>
      </div>
    </div>
  );
}
