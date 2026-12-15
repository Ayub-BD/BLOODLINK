"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, Clock, MapPin, Calendar, Activity } from "lucide-react";
import { donorApi, responseApi } from "@/services/endpoints";
import { EmergencyBadge, BloodGroupPill } from "@/components/ui/Badges";
import { formatDate } from "@/lib/utils";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function DonorRequestsPage() {
  return (
    <ProtectedRoute role="donor">
      <Inner />
    </ProtectedRoute>
  );
}

function Inner() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    donorApi.incomingRequests()
      .then(r => setRows(r.results || []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const respond = async (matchId: number, status: "accepted" | "rejected") => {
    try {
      await responseApi.create(matchId, status);
      toast.success(`You ${status} the request.`);
      load();
    } catch (e: any) {
      toast.error(e?.friendlyMessage || "Could not submit response.");
    }
  };

  if (loading) return <div className="text-sm text-slate-500">Loading…</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold text-brand-navy">Incoming Blood Requests</h2>
        <span className="chip-blue">{rows.length} active</span>
      </div>

      {rows.length === 0 ? (
        <div className="card text-center py-12">
          <Activity className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-4 text-sm text-slate-500">No active matching requests for you right now.</p>
          <p className="text-xs text-slate-400">Critical requests matching your blood group will appear here automatically.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {rows.map((r, i) => (
            <motion.div
              key={r.match_id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 60 }}
              className="card"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <BloodGroupPill group={r.required_blood_group} />
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-semibold text-brand-navy">{r.patient_name}</h3>
                      <EmergencyBadge level={r.emergency_level} />
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      Request ID: <span className="font-mono">{r.request_id}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {r.hospital_name}</span>
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {formatDate(r.required_date)}</span>
                      <span>Score: <strong className="text-brand-red">{r.suitability_score}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  {r.my_response ? (
                    <span className={`chip ${r.my_response.status === "accepted" ? "chip-green" : "chip-gray"}`}>
                      {r.my_response.status === "accepted"
                        ? <><CheckCircle2 className="h-3 w-3" /> Accepted</>
                        : <><XCircle className="h-3 w-3" /> Rejected</>}
                    </span>
                  ) : (
                    <div className="flex gap-2">
                      <button onClick={() => respond(r.match_id, "accepted")} className="btn-primary px-4 py-2 text-xs">
                        <CheckCircle2 className="h-4 w-4" /> Accept
                      </button>
                      <button onClick={() => respond(r.match_id, "rejected")} className="btn-secondary px-4 py-2 text-xs">
                        <XCircle className="h-4 w-4" /> Reject
                      </button>
                    </div>
                  )}
                  <span className="flex items-center gap-1 text-xs text-slate-400">
                    <Clock className="h-3 w-3" /> Matched {formatDate(r.required_date)}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
