"use client";
import { Suspense, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Search, RefreshCw, Star, Phone, Mail, MapPin, X, Activity,
} from "lucide-react";
import { requestApi, matchingApi, reviewApi } from "@/services/endpoints";
import type { BloodRequest, MatchResult } from "@/types";
import { EmergencyBadge, StatusBadge, BloodGroupPill } from "@/components/ui/Badges";
import { formatDate, timeAgo } from "@/lib/utils";
import ProtectedRoute from "@/components/ProtectedRoute";
import StarRating from "@/components/ui/StarRating";

export default function ReceiverRequestsPage() {
  return (
    <ProtectedRoute role="receiver">
      <Suspense fallback={<div className="text-sm text-slate-500">Loading…</div>}>
        <Inner />
      </Suspense>
    </ProtectedRoute>
  );
}

function Inner() {
  const params = useSearchParams();
  const [rows, setRows] = useState<BloodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<BloodRequest | null>(null);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [loadingMatch, setLoadingMatch] = useState(false);
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState("");
  const [submittingRating, setSubmittingRating] = useState(false);

  useEffect(() => {
    requestApi.list().then(r => setRows(r.results || [])).catch(() => setRows([])).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const focusId = params.get("focus");
    if (focusId && rows.length) {
      const r = rows.find(x => x.id === Number(focusId));
      if (r) openDetail(r);
    }
  }, [params, rows]);

  const openDetail = async (req: BloodRequest) => {
    setSelected(req);
    setMatchResult(null);
    setLoadingMatch(true);
    try {
      const m = await matchingApi.detail(req.id);
      setMatchResult(m);
    } catch {
      toast.error("Could not load matching donors.");
    } finally {
      setLoadingMatch(false);
    }
  };

  const refresh = async () => {
    if (!selected) return;
    try {
      const m = await matchingApi.refresh(selected.id);
      setMatchResult(m);
      toast.success("Refreshed.");
    } catch {
      toast.error("Refresh failed.");
    }
  };

  const cancel = async (req: BloodRequest) => {
    try {
      await requestApi.changeStatus(req.id, "cancelled");
      toast.success("Request cancelled.");
      setRows(rs => rs.map(r => r.id === req.id ? { ...r, status: "cancelled" } : r));
      if (selected?.id === req.id) setSelected(s => s ? { ...s, status: "cancelled" } : null);
    } catch {
      toast.error("Could not cancel.");
    }
  };

  const submitRating = async (donorId: number) => {
    if (!selected) return;
    setSubmittingRating(true);
    try {
      await reviewApi.create(donorId, selected.id, rating, feedback);
      toast.success("Thanks for your feedback!");
      setFeedback("");
    } catch (e: any) {
      toast.error(e?.friendlyMessage || "Could not submit review.");
    } finally {
      setSubmittingRating(false);
    }
  };

  if (loading) return <div className="text-sm text-slate-500">Loading…</div>;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-1">
        <h2 className="font-display text-xl font-semibold text-brand-navy">My Requests</h2>
        <div className="mt-4 space-y-3">
          {rows.length === 0 ? (
            <div className="card text-center py-12">
              <Search className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-4 text-sm text-slate-500">No requests yet.</p>
            </div>
          ) : rows.map(r => (
            <button
              key={r.id}
              onClick={() => openDetail(r)}
              className={`card w-full text-left transition hover:border-brand-red/30 ${
                selected?.id === r.id ? "border-brand-red ring-2 ring-brand-red/20" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-display font-semibold text-brand-navy">{r.patient_name}</div>
                  <div className="text-xs text-slate-500 font-mono">{r.request_id}</div>
                </div>
                <BloodGroupPill group={r.required_blood_group} size="sm" />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <EmergencyBadge level={r.emergency_level} />
                <StatusBadge status={r.status} />
                <span className="text-xs text-slate-400">{timeAgo(r.created_at)}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-2">
        <AnimatePresence mode="wait">
          {!selected ? (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="card text-center py-16">
              <Activity className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-4 text-sm text-slate-500">Select a request to view matched donors.</p>
            </motion.div>
          ) : (
            <motion.div key={selected.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        className="space-y-4">
              <div className="card">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-semibold text-brand-navy">{selected.patient_name}</h3>
                      <EmergencyBadge level={selected.emergency_level} />
                      <StatusBadge status={selected.status} />
                    </div>
                    <div className="mt-1 text-xs text-slate-500 font-mono">{selected.request_id}</div>
                  </div>
                  <button onClick={() => setSelected(null)} className="btn-ghost p-2"><X className="h-4 w-4" /></button>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
                  <Info label="Blood Group" value={selected.required_blood_group} />
                  <Info label="Hospital" value={selected.hospital_name} />
                  <Info label="Hospital Location" value={selected.hospital_location} />
                  <Info label="Division / District" value={`${selected.division} / ${selected.district}`} />
                  <Info label="Quantity (bags)" value={selected.required_quantity.toString()} />
                  <Info label="Required Date" value={formatDate(selected.required_date)} />
                  <Info label="Patient Contact" value={selected.patient_contact_number} />
                  <Info label="Created" value={formatDate(selected.created_at)} />
                </div>
                {selected.additional_instructions && (
                  <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                    <strong className="text-brand-navy">Instructions:</strong> {selected.additional_instructions}
                  </div>
                )}
                <div className="mt-4 flex gap-2">
                  <button onClick={refresh} className="btn-secondary text-xs"><RefreshCw className="h-4 w-4" /> Refresh Matches</button>
                  {selected.status === "pending" && (
                    <button onClick={() => cancel(selected)}
                            className="btn-ghost text-xs text-danger hover:bg-red-50">
                      Cancel Request
                    </button>
                  )}
                </div>
              </div>

              <div className="card">
                <h4 className="font-display font-semibold text-brand-navy">Matched Donors</h4>
                {loadingMatch ? (
                  <p className="mt-3 text-sm text-slate-500">Loading matched donors…</p>
                ) : matchResult ? (
                  <>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                      <div className="rounded-lg bg-slate-50 p-2 text-center">
                        <div className="text-slate-500">Compatible</div>
                        <div className="font-display font-bold text-brand-navy">{matchResult.total_compatible_donors}</div>
                      </div>
                      <div className="rounded-lg bg-green-50 p-2 text-center">
                        <div className="text-slate-500">Eligible</div>
                        <div className="font-display font-bold text-success">{matchResult.eligible_donors_count}</div>
                      </div>
                      <div className="rounded-lg bg-amber-50 p-2 text-center">
                        <div className="text-slate-500">Excluded</div>
                        <div className="font-display font-bold text-warning">{matchResult.excluded_donors_count}</div>
                      </div>
                    </div>
                    {matchResult.ranked_donors.length === 0 ? (
                      <p className="mt-4 text-sm text-slate-500">No eligible donors right now.</p>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {matchResult.ranked_donors.map(d => (
                          <div key={d.donor_id} className="rounded-xl border border-slate-100 p-3">
                            <div className="flex items-start justify-between">
                              <div className="flex items-center gap-3">
                                <div className="grid h-10 w-10 place-items-center rounded-full bg-brand-pink text-brand-red font-bold">
                                  {d.name[0]}
                                </div>
                                <div>
                                  <div className="font-medium text-brand-navy">{d.name}</div>
                                  <div className="flex items-center gap-2 text-xs text-slate-500">
                                    <BloodGroupPill group={d.blood_group} size="sm" />
                                    <span>{d.division} / {d.district}</span>
                                    <span>Score: <strong className="text-brand-red">{d.suitability_score}</strong></span>
                                  </div>
                                </div>
                              </div>
                              {d.contact ? (
                                <div className="flex gap-1">
                                  <a href={`tel:${d.contact.phone}`} className="btn-primary px-2 py-1.5 text-xs">
                                    <Phone className="h-3 w-3" />
                                  </a>
                                  <a href={`mailto:${d.contact.email}`} className="btn-secondary px-2 py-1.5 text-xs">
                                    <Mail className="h-3 w-3" />
                                  </a>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">No consent</span>
                              )}
                            </div>
                            {selected.status === "fulfilled" && d.contact && (
                              <div className="mt-3 border-t border-slate-100 pt-3">
                                <div className="text-xs text-slate-500 mb-2">Rate this donor:</div>
                                <StarRating value={rating} onChange={setRating} size={20} />
                                <textarea
                                  className="input mt-2 min-h-[60px] text-xs"
                                  placeholder="Leave feedback (optional)"
                                  value={feedback}
                                  onChange={e => setFeedback(e.target.value)}
                                />
                                <button
                                  disabled={submittingRating}
                                  onClick={() => submitRating(d.donor_id)}
                                  className="btn-primary mt-2 text-xs"
                                >
                                  <Star className="h-3 w-3" /> Submit Review
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">Could not load matches.</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-slate-500">{label}</div>
      <div className="text-sm font-medium text-brand-navy">{value}</div>
    </div>
  );
}
