"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { motion } from "framer-motion";
import {
  Droplet, Search, Phone, Mail, MapPin, Star, RefreshCw, Activity,
  CheckCircle2, AlertCircle,
} from "lucide-react";
import { requestApi, matchingApi } from "@/services/endpoints";
import { BLOOD_GROUPS, DIVISIONS, DISTRICTS_BY_DIVISION, formatDate } from "@/lib/utils";
import { EmergencyBadge, BloodGroupPill, StatusBadge } from "@/components/ui/Badges";
import ProtectedRoute from "@/components/ProtectedRoute";
import type { MatchResult, ScoredDonor, BloodRequest } from "@/types";

const schema = z.object({
  patient_name: z.string().min(2, "Patient name required"),
  required_blood_group: z.string().refine(v => BLOOD_GROUPS.includes(v as any), "Pick a blood group"),
  hospital_name: z.string().min(2, "Hospital required"),
  hospital_location: z.string().min(2, "Hospital location required"),
  division: z.string().min(1, "Required"),
  district: z.string().min(1, "Required"),
  city: z.string().optional(),
  required_quantity: z.coerce.number().min(1, "At least 1"),
  emergency_level: z.enum(["normal", "urgent", "critical"]),
  required_date: z.string().min(1, "Date required"),
  patient_contact_number: z.string().min(6, "Phone required"),
  additional_instructions: z.string().optional(),
});

export default function NewRequestPage() {
  return (
    <ProtectedRoute role="receiver">
      <Inner />
    </ProtectedRoute>
  );
}

function Inner() {
  const router = useRouter();
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: { emergency_level: "normal", required_quantity: 1 },
  });
  const [submitting, setSubmitting] = useState(false);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [requestId, setRequestId] = useState<number | null>(null);
  const [filter, setFilter] = useState<{ bg?: string; avail?: string; sort: string }>({ sort: "score" });
  const division = watch("division");

  const onSubmit = async (data: any) => {
    setSubmitting(true);
    try {
      const created: BloodRequest = await requestApi.create(data);
      setRequestId(created.id);
      const result = await matchingApi.detail(created.id);
      setMatchResult(result);
      toast.success(`Request ${created.request_id} created — ${result.eligible_donors_count} matching donor(s).`);
    } catch (e: any) {
      toast.error(e?.friendlyMessage || "Could not create request.");
    } finally {
      setSubmitting(false);
    }
  };

  const refresh = async () => {
    if (!requestId) return;
    try {
      const r = await matchingApi.refresh(requestId);
      setMatchResult(r);
      toast.success("Matching results refreshed.");
    } catch {
      toast.error("Refresh failed.");
    }
  };

  if (matchResult && requestId) {
    return <DonorSearchResults result={matchResult} filter={filter} setFilter={setFilter}
                                onRefresh={refresh} refreshing={submitting}
                                onReset={() => { setMatchResult(null); setRequestId(null); }} />;
  }

  return (
    <div className="max-w-3xl">
      <h2 className="font-display text-xl font-semibold text-brand-navy">Create a Blood Request</h2>
      <p className="mt-1 text-sm text-slate-600">
        Fill in the patient and hospital details. Our matching engine runs the moment you submit.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 card space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Patient Name" error={errors.patient_name?.message}>
            <input className="input" {...register("patient_name")} placeholder="Patient full name" />
          </Field>
          <Field label="Required Blood Group" error={errors.required_blood_group?.message}>
            <select className="input" {...register("required_blood_group")}>
              <option value="">Select…</option>
              {BLOOD_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </Field>
          <Field label="Hospital Name" error={errors.hospital_name?.message}>
            <input className="input" {...register("hospital_name")} placeholder="Square Hospital" />
          </Field>
          <Field label="Hospital Location" error={errors.hospital_location?.message}>
            <input className="input" {...register("hospital_location")} placeholder="Address line" />
          </Field>
          <Field label="Division" error={errors.division?.message}>
            <select className="input" {...register("division")}
                    onChange={e => { setValue("division", e.target.value); setValue("district", ""); }}>
              <option value="">Select…</option>
              {DIVISIONS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="District" error={errors.district?.message}>
            <select className="input" {...register("district")}>
              <option value="">Select…</option>
              {(DISTRICTS_BY_DIVISION[division || ""] || []).map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="City / Area"><input className="input" {...register("city")} /></Field>
          <Field label="Required Quantity (bags)" error={errors.required_quantity?.message}>
            <input type="number" min={1} className="input" {...register("required_quantity")} />
          </Field>
          <Field label="Emergency Level">
            <select className="input" {...register("emergency_level")}>
              <option value="normal">Normal</option>
              <option value="urgent">Urgent</option>
              <option value="critical">Critical</option>
            </select>
          </Field>
          <Field label="Required Date" error={errors.required_date?.message}>
            <input type="date" className="input" {...register("required_date")} />
          </Field>
          <Field label="Patient Contact Number" error={errors.patient_contact_number?.message}>
            <input className="input" {...register("patient_contact_number")} placeholder="+8801..." />
          </Field>
        </div>

        <Field label="Additional Instructions">
          <textarea className="input min-h-[100px]" {...register("additional_instructions")}
                    placeholder="Any special instructions for donors" />
        </Field>

        <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
          {submitting ? "Creating & matching…" : <>Create Request &amp; Find Donors <Search className="h-4 w-4" /></>}
        </button>
      </form>
    </div>
  );
}

function DonorSearchResults({
  result, filter, setFilter, onRefresh, refreshing, onReset,
}: {
  result: MatchResult;
  filter: { bg?: string; avail?: string; sort: string };
  setFilter: (f: any) => void;
  onRefresh: () => void;
  refreshing: boolean;
  onReset: () => void;
}) {
  let donors = [...result.ranked_donors];
  if (filter.bg) donors = donors.filter(d => d.blood_group === filter.bg);
  if (filter.avail === "true") donors = donors.filter(d => d.available);
  if (filter.sort === "score") donors.sort((a, b) => b.suitability_score - a.suitability_score);
  if (filter.sort === "rating") donors.sort((a, b) => b.rating_avg - a.rating_avg);

  return (
    <div className="space-y-6">
      <div className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg font-semibold text-brand-navy">Matching Donors</h2>
            <EmergencyBadge level={result.request.emergency_level} />
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Request <span className="font-mono">{result.request.request_id}</span> · Patient {result.request.patient_name}
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={onRefresh} disabled={refreshing}
                  className="btn-secondary px-3 py-2 text-xs">
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button onClick={onReset} className="btn-ghost text-xs">New Request</button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Total Compatible" value={result.total_compatible_donors} icon={Activity} />
        <Stat label="Eligible" value={result.eligible_donors_count} icon={CheckCircle2} color="text-success" />
        <Stat label="Excluded" value={result.excluded_donors_count} icon={AlertCircle} color="text-warning" />
      </div>

      <div className="card flex flex-wrap items-center gap-3">
        <span className="text-xs uppercase tracking-wider text-slate-500">Filters:</span>
        <select value={filter.bg || ""} onChange={e => setFilter({ ...filter, bg: e.target.value || undefined })}
                className="input max-w-[150px] py-2 text-xs">
          <option value="">All Blood Groups</option>
          {BLOOD_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
        <select value={filter.avail || ""} onChange={e => setFilter({ ...filter, avail: e.target.value || undefined })}
                className="input max-w-[150px] py-2 text-xs">
          <option value="">All Availability</option>
          <option value="true">Available only</option>
        </select>
        <select value={filter.sort} onChange={e => setFilter({ ...filter, sort: e.target.value })}
                className="input max-w-[160px] py-2 text-xs">
          <option value="score">Highest Match Score</option>
          <option value="rating">Highest Rating</option>
        </select>
      </div>

      {donors.length === 0 ? (
        <div className="card text-center py-12">
          <Search className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-4 text-sm text-slate-500">No donors match these filters.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {donors.map((d, i) => <DonorCard key={d.donor_id} donor={d} index={i} />)}
        </div>
      )}

      {result.excluded_donors.length > 0 && (
        <details className="card">
          <summary className="cursor-pointer text-sm font-medium text-brand-navy">
            Excluded donors ({result.excluded_donors.length})
          </summary>
          <ul className="mt-3 space-y-2 text-xs text-slate-600">
            {result.excluded_donors.map(x => (
              <li key={x.donor_id} className="flex items-center gap-2">
                <AlertCircle className="h-3 w-3 text-warning" /> Donor #{x.donor_id}: {x.reason}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function DonorCard({ donor, index }: { donor: ScoredDonor; index: number }) {
  const maxScore = 100;
  const pct = Math.min(100, (donor.suitability_score / maxScore) * 100);
  const relationLabel = donor.location_relation === "same" ? "Same district"
    : donor.location_relation === "nearby" ? "Nearby (same division)" : "Different division";
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 60 }}
      className="card"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-brand-pink text-brand-red font-bold">
            {donor.name[0]}
          </div>
          <div>
            <h3 className="font-display font-semibold text-brand-navy">{donor.name}</h3>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <BloodGroupPill group={donor.blood_group} size="sm" />
              {donor.rating_count > 0 && (
                <span className="flex items-center gap-1 text-amber-600">
                  <Star className="h-3 w-3 fill-amber-400" /> {donor.rating_avg} ({donor.rating_count})
                </span>
              )}
            </div>
          </div>
        </div>
        {donor.available ? <span className="chip-green">Available</span> : <span className="chip-gray">Unavailable</span>}
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">Suitability Score</span>
          <span className="font-display font-bold text-brand-red">{donor.suitability_score}</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-brand-red to-brand-coral"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.7, delay: index * 0.04 }}
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
        <Meta icon={MapPin} label="Location" value={`${donor.division} / ${donor.district}`} />
        <Meta icon={Activity} label="Distance" value={relationLabel} />
        <Meta icon={Droplet} label="Last Donation"
              value={donor.days_since_last_donation != null ? `${donor.days_since_last_donation}d ago` : "Never"} />
        <Meta icon={CheckCircle2} label="Eligible" value={donor.eligible ? "Yes" : "No"} />
      </div>

      {donor.suitability_score > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {Object.entries(donor.score_breakdown).map(([k, v]) => (
            <span key={k} className="chip bg-brand-pink/60 text-brand-red-deep text-[10px]">
              {k.replace(/_/g, " ")} +{v}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 border-t border-slate-100 pt-3">
        {donor.contact ? (
          <div className="flex flex-wrap gap-2">
            <a href={`tel:${donor.contact.phone}`} className="btn-primary px-3 py-2 text-xs">
              <Phone className="h-3 w-3" /> Call
            </a>
            <a href={`mailto:${donor.contact.email}`} className="btn-secondary px-3 py-2 text-xs">
              <Mail className="h-3 w-3" /> Email
            </a>
            <span className="ml-auto self-center text-xs text-slate-400">
              Phone &amp; email revealed — donor consented
            </span>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Contact information hidden — donor did not consent to contact sharing.
          </p>
        )}
      </div>
    </motion.div>
  );
}

function Meta({ icon: Icon, label, value }: any) {
  return (
    <div className="rounded-lg bg-slate-50 p-2">
      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-500">
        <Icon className="h-3 w-3" /> {label}
      </div>
      <div className="mt-0.5 text-sm font-medium text-brand-navy">{value}</div>
    </div>
  );
}

function Stat({ label, value, icon: Icon, color }: any) {
  return (
    <div className="card flex items-center gap-3">
      <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-pink text-brand-red">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <div className="text-xs uppercase tracking-wider text-slate-500">{label}</div>
        <div className={`font-display text-xl font-bold ${color || "text-brand-navy"}`}>{value}</div>
      </div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: any; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-danger">{String(error)}</p>}
    </div>
  );
}
