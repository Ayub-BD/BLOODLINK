"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Search, Ban, CheckCircle2, Mail, Phone, Star } from "lucide-react";
import { adminApi } from "@/services/endpoints";
import type { DonorProfile } from "@/types";
import { BloodGroupPill } from "@/components/ui/Badges";
import { BLOOD_GROUPS, DIVISIONS, formatDate } from "@/lib/utils";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function AdminDonorsPage() {
  return (
    <ProtectedRoute role="admin">
      <Inner />
    </ProtectedRoute>
  );
}

function Inner() {
  const [rows, setRows] = useState<DonorProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<{ blood_group?: string; division?: string; available?: string; search?: string }>({});
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);

  useEffect(() => {
    setLoading(true);
    adminApi.donors({ ...filters, page }).then(r => {
      setRows(r.results || []);
      setCount(r.count || 0);
    }).catch(() => setRows([])).finally(() => setLoading(false));
  }, [filters, page]);

  const toggleSuspend = async (id: number) => {
    try {
      const res = await adminApi.toggleDonorSuspension(id);
      toast.success(res.is_suspended ? "Donor suspended." : "Donor reactivated.");
      setRows(rs => rs.map(d => d.id === id ? { ...d, user: { ...d.user, is_suspended: res.is_suspended } } : d));
    } catch {
      toast.error("Could not update.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-brand-navy">Donor Management</h2>
        <p className="text-sm text-slate-500">{count} registered donors.</p>
      </div>

      <div className="card flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            className="input pl-9 max-w-xs"
            placeholder="Search name / email / phone"
            value={filters.search || ""}
            onChange={e => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <select className="input max-w-[140px]" value={filters.blood_group || ""}
                onChange={e => setFilters({ ...filters, blood_group: e.target.value || undefined })}>
          <option value="">All Blood Groups</option>
          {BLOOD_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
        <select className="input max-w-[140px]" value={filters.division || ""}
                onChange={e => setFilters({ ...filters, division: e.target.value || undefined })}>
          <option value="">All Divisions</option>
          {DIVISIONS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select className="input max-w-[140px]" value={filters.available || ""}
                onChange={e => setFilters({ ...filters, available: e.target.value || undefined })}>
          <option value="">All</option>
          <option value="true">Available</option>
          <option value="false">Unavailable</option>
        </select>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">Loading donors…</div>
      ) : rows.length === 0 ? (
        <div className="card text-center py-12 text-sm text-slate-500">No donors match these filters.</div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Donor</th>
                  <th className="px-4 py-3">Blood</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Last Donation</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(d => (
                  <tr key={d.id} className="hover:bg-brand-pink/30">
                    <td className="px-4 py-3">
                      <div className="font-medium text-brand-navy">{d.user.full_name || "—"}</div>
                      <div className="text-xs text-slate-500">{d.user.email}</div>
                    </td>
                    <td className="px-4 py-3"><BloodGroupPill group={d.blood_group} size="sm" /></td>
                    <td className="px-4 py-3 text-slate-600">
                      <div>{d.division}</div>
                      <div className="text-xs text-slate-500">{d.district}{d.city ? ` / ${d.city}` : ""}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div className="flex items-center gap-1"><Mail className="h-3 w-3" /> {d.user.email}</div>
                      <div className="mt-1 flex items-center gap-1"><Phone className="h-3 w-3" /> {d.user.phone || "—"}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(d.last_donation_date)}</td>
                    <td className="px-4 py-3">
                      {d.rating_count > 0 ? (
                        <span className="flex items-center gap-1 text-amber-600">
                          <Star className="h-3 w-3 fill-amber-400" /> {d.rating_avg} ({d.rating_count})
                        </span>
                      ) : <span className="text-xs text-slate-400">No ratings</span>}
                    </td>
                    <td className="px-4 py-3">
                      {d.user.is_suspended ? (
                        <span className="chip-gray">Suspended</span>
                      ) : d.available ? (
                        <span className="chip-green">Available</span>
                      ) : (
                        <span className="chip-gray">Unavailable</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => toggleSuspend(d.id)}
                              className={`btn text-xs px-2 py-1.5 ${d.user.is_suspended ? "btn-secondary" : "btn-ghost text-danger"}`}>
                        {d.user.is_suspended ? <><CheckCircle2 className="h-3 w-3" /> Reactivate</> : <><Ban className="h-3 w-3" /> Suspend</>}
                      </button>
                    </td>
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
