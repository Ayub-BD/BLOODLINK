"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Search } from "lucide-react";
import { adminApi, requestApi } from "@/services/endpoints";
import type { BloodRequest } from "@/types";
import { EmergencyBadge, StatusBadge, BloodGroupPill } from "@/components/ui/Badges";
import { BLOOD_GROUPS, formatDateTime } from "@/lib/utils";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function AdminRequestsPage() {
  return (
    <ProtectedRoute role="admin">
      <Inner />
    </ProtectedRoute>
  );
}

function Inner() {
  const [rows, setRows] = useState<BloodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<{ emergency_level?: string; status?: string; required_blood_group?: string; search?: string }>({});
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);

  useEffect(() => {
    setLoading(true);
    adminApi.requests({ ...filters, page }).then(r => {
      setRows(r.results || []);
      setCount(r.count || 0);
    }).finally(() => setLoading(false));
  }, [filters, page]);

  const changeStatus = async (req: BloodRequest, status: string) => {
    try {
      const updated = await requestApi.changeStatus(req.id, status);
      setRows(rs => rs.map(r => r.id === req.id ? updated : r));
      toast.success(`Request ${updated.request_id} marked ${status}.`);
    } catch (e: any) {
      toast.error(e?.friendlyMessage || "Could not update status.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-brand-navy">Blood Request Management</h2>
        <p className="text-sm text-slate-500">{count} requests.</p>
      </div>

      <div className="card flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input className="input pl-9 max-w-xs" placeholder="Search request id / patient / hospital"
                 value={filters.search || ""}
                 onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <select className="input max-w-[140px]" value={filters.emergency_level || ""}
                onChange={e => setFilters({ ...filters, emergency_level: e.target.value || undefined })}>
          <option value="">All Priorities</option>
          <option value="critical">Critical</option>
          <option value="urgent">Urgent</option>
          <option value="normal">Normal</option>
        </select>
        <select className="input max-w-[140px]" value={filters.status || ""}
                onChange={e => setFilters({ ...filters, status: e.target.value || undefined })}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select className="input max-w-[140px]" value={filters.required_blood_group || ""}
                onChange={e => setFilters({ ...filters, required_blood_group: e.target.value || undefined })}>
          <option value="">All Blood Groups</option>
          {BLOOD_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">Loading requests…</div>
      ) : rows.length === 0 ? (
        <div className="card text-center py-12 text-sm text-slate-500">No requests match these filters.</div>
      ) : (
        <div className="space-y-3">
          {rows.map(r => (
            <div key={r.id} className="card">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <BloodGroupPill group={r.required_blood_group} />
                  <div>
                    <div className="font-display font-semibold text-brand-navy">{r.patient_name}</div>
                    <div className="text-xs text-slate-500 font-mono">{r.request_id} · {r.receiver_email}</div>
                    <div className="text-xs text-slate-600 mt-1">{r.hospital_name} · {r.hospital_location}</div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <EmergencyBadge level={r.emergency_level} />
                  <StatusBadge status={r.status} />
                  <span className="text-xs text-slate-400">{formatDateTime(r.created_at)}</span>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-500">Qty: <strong>{r.required_quantity}</strong></span>
                <span className="text-xs text-slate-500">Contact: <strong>{r.patient_contact_number}</strong></span>
                {r.status === "pending" && (
                  <>
                    <button onClick={() => changeStatus(r, "fulfilled")} className="btn-primary text-xs px-3 py-1.5">
                      Mark Fulfilled
                    </button>
                    <button onClick={() => changeStatus(r, "cancelled")} className="btn-ghost text-xs text-danger px-3 py-1.5">
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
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
