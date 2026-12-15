"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Phone, Mail, Clock, AlertCircle } from "lucide-react";
import { adminApi } from "@/services/endpoints";
import type { DelayedResponse } from "@/types";
import { EmergencyBadge } from "@/components/ui/Badges";
import { formatDateTime } from "@/lib/utils";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function DelayedResponsesPage() {
  return (
    <ProtectedRoute role="admin">
      <Inner />
    </ProtectedRoute>
  );
}

function Inner() {
  const [rows, setRows] = useState<DelayedResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [followUpFor, setFollowUpFor] = useState<number | null>(null);
  const [channel, setChannel] = useState("call");
  const [outcome, setOutcome] = useState("");
  const [detail, setDetail] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    adminApi.delayedResponses().then(r => setRows(r.results || [])).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const submit = async (matchId: number) => {
    setSaving(true);
    try {
      await adminApi.followUp(matchId, channel, outcome, detail);
      toast.success("Follow-up recorded.");
      setFollowUpFor(null);
      setOutcome(""); setDetail("");
    } catch (e: any) {
      toast.error(e?.friendlyMessage || "Could not record follow-up.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-brand-navy">Delayed Donor Responses</h2>
        <p className="text-sm text-slate-500">
          Donor matches that have not been responded to within the configured timeout window.
        </p>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">Loading…</div>
      ) : rows.length === 0 ? (
        <div className="card text-center py-12">
          <Clock className="mx-auto h-10 w-10 text-success" />
          <p className="mt-4 text-sm text-slate-500">No delayed responses right now.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map(r => (
            <div key={r.match_id} className="card">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 font-mono">{r.request_id}</span>
                    <EmergencyBadge level={r.emergency_level} />
                  </div>
                  <div className="mt-1 font-display font-semibold text-brand-navy">{r.patient_name}</div>
                  <div className="text-xs text-slate-500 mt-1">
                    Match created: {formatDateTime(r.match_created_at)} · Request created: {formatDateTime(r.request_created_at)}
                  </div>
                  <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
                    <div className="rounded-lg bg-slate-50 p-2">
                      <div className="font-medium text-brand-navy">Donor: {r.donor_name}</div>
                      <div className="mt-1 flex gap-2">
                        <a href={`tel:${r.donor_phone}`} className="text-brand-red hover:underline flex items-center gap-1">
                          <Phone className="h-3 w-3" /> {r.donor_phone}
                        </a>
                        <a href={`mailto:${r.donor_email}`} className="text-brand-red hover:underline flex items-center gap-1">
                          <Mail className="h-3 w-3" /> Email
                        </a>
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-2">
                      <div className="font-medium text-brand-navy">Receiver</div>
                      <div className="mt-1 flex gap-2">
                        <a href={`tel:${r.receiver_phone}`} className="text-brand-red hover:underline flex items-center gap-1">
                          <Phone className="h-3 w-3" /> {r.receiver_phone}
                        </a>
                        <a href={`mailto:${r.receiver_email}`} className="text-brand-red hover:underline flex items-center gap-1">
                          <Mail className="h-3 w-3" /> Email
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
                <button onClick={() => setFollowUpFor(r.match_id)}
                        className="btn-secondary text-xs px-3 py-2">
                  <AlertCircle className="h-3 w-3" /> Record Follow-up
                </button>
              </div>

              {followUpFor === r.match_id && (
                <div className="mt-3 border-t border-slate-100 pt-3 space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <select className="input max-w-[120px] py-2 text-xs" value={channel} onChange={e => setChannel(e.target.value)}>
                      <option value="call">Call</option>
                      <option value="email">Email</option>
                      <option value="sms">SMS</option>
                    </select>
                    <input className="input max-w-[200px] py-2 text-xs" placeholder="Outcome"
                           value={outcome} onChange={e => setOutcome(e.target.value)} />
                  </div>
                  <textarea className="input min-h-[60px] text-xs" placeholder="Detail / note"
                            value={detail} onChange={e => setDetail(e.target.value)} />
                  <div className="flex gap-2">
                    <button disabled={saving} onClick={() => submit(r.match_id)} className="btn-primary text-xs">
                      {saving ? "Saving…" : "Save Follow-up"}
                    </button>
                    <button onClick={() => setFollowUpFor(null)} className="btn-ghost text-xs">Cancel</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
