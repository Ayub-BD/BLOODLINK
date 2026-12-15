"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { History, MapPin, Calendar, Droplet } from "lucide-react";
import { donorApi } from "@/services/endpoints";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/Badges";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function DonorHistoryPage() {
  return (
    <ProtectedRoute role="donor">
      <Inner />
    </ProtectedRoute>
  );
}

function Inner() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    donorApi.history()
      .then(r => setRows(r.results || []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-500">Loading…</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold text-brand-navy">Donation History</h2>
        <span className="chip-blue">{rows.length} total</span>
      </div>

      {rows.length === 0 ? (
        <div className="card text-center py-12">
          <History className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-4 text-sm text-slate-500">No completed donations yet.</p>
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Request ID</th>
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-5 py-3">Hospital</th>
                  <th className="px-5 py-3">Blood Group</th>
                  <th className="px-5 py-3">Donated At</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((h, i) => (
                  <motion.tr
                    key={i}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 40 }}
                    className="hover:bg-brand-pink/30"
                  >
                    <td className="px-5 py-3 font-mono text-xs">{h.request_id}</td>
                    <td className="px-5 py-3 text-brand-navy">{h.patient_name}</td>
                    <td className="px-5 py-3 text-slate-600">
                      <span className="flex items-center gap-1"><MapPin className="h-3 w-3 text-slate-400" /> {h.hospital}</span>
                    </td>
                    <td className="px-5 py-3"><span className="chip-red">{h.blood_group}</span></td>
                    <td className="px-5 py-3 text-slate-600">
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3 text-slate-400" /> {formatDate(h.donated_at)}</span>
                    </td>
                    <td className="px-5 py-3"><StatusBadge status={h.status} /></td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
