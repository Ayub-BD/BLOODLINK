"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { motion } from "framer-motion";
import {
  Droplet, HeartHandshake, Calendar, Activity, Inbox, History,
  Star, ToggleLeft, ToggleRight,
} from "lucide-react";
import { donorApi } from "@/services/endpoints";
import type { DonorProfile } from "@/types";
import { BloodGroupPill } from "@/components/ui/Badges";
import { formatDate } from "@/lib/utils";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function DonorOverviewPage() {
  return (
    <ProtectedRoute role="donor">
      <Overview />
    </ProtectedRoute>
  );
}

function Overview() {
  const [profile, setProfile] = useState<DonorProfile | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [incoming, setIncoming] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    Promise.all([
      donorApi.me().then(setProfile).catch(() => null),
      donorApi.history().then(r => setHistory(r.results || [])).catch(() => setHistory([])),
      donorApi.incomingRequests().then(r => setIncoming(r.results || [])).catch(() => setIncoming([])),
    ]).finally(() => setLoading(false));
  }, []);

  const toggleAvailability = async () => {
    if (!profile) return;
    setToggling(true);
    try {
      const updated = await donorApi.setAvailability(!profile.available);
      setProfile(updated);
      toast.success(`You are now ${updated.available ? "AVAILABLE" : "UNAVAILABLE"} for matching.`);
    } catch {
      toast.error("Could not update availability.");
    } finally {
      setToggling(false);
    }
  };

  if (loading) return <div className="text-sm text-slate-500">Loading dashboard…</div>;
  if (!profile) return <div className="text-sm text-danger">Could not load donor profile.</div>;

  const completedDonations = history.length;
  const eligible = profile.eligible;
  const daysLeft = profile.days_since_last_donation != null
    ? Math.max(0, 120 - profile.days_since_last_donation) : 0;

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Blood Group" icon={Droplet}
          value={<BloodGroupPill group={profile.blood_group} size="sm" />} />
        <StatCard label="Availability" icon={Activity}
          value={profile.available ? "Available" : "Unavailable"}
          color={profile.available ? "text-success" : "text-slate-500"} />
        <StatCard label="Donation Eligibility" icon={HeartHandshake}
          value={eligible ? "Eligible" : daysLeft > 0 ? `${daysLeft}d left` : "Not eligible"}
          color={eligible ? "text-success" : "text-warning"} />
        <StatCard label="Completed Donations" icon={History} value={completedDonations.toString()} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className="card lg:col-span-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-brand-navy">Profile Snapshot</h3>
              <p className="mt-1 text-sm text-slate-600">Your donor profile summary.</p>
            </div>
            <Link href="/donor/profile" className="btn-ghost text-sm">Edit</Link>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Info label="Full Name" value={profile.user.full_name || "—"} />
            <Info label="Email" value={profile.user.email} />
            <Info label="Phone" value={profile.user.phone || "—"} />
            <Info label="Location" value={`${profile.division} / ${profile.district}`} />
            <Info label="City" value={profile.city || "—"} />
            <Info label="Last Donation" value={formatDate(profile.last_donation_date)} />
            <Info label="Rating" value={`${profile.rating_avg} (${profile.rating_count})`} />
            <Info label="Member Since" value={formatDate(profile.created_at)} />
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className="card">
          <h3 className="font-display text-lg font-semibold text-brand-navy">Availability</h3>
          <p className="mt-1 text-sm text-slate-600">
            When you toggle off, the matching engine will exclude you from new requests.
          </p>
          <button
            disabled={toggling}
            onClick={toggleAvailability}
            className={`mt-5 flex w-full items-center justify-between rounded-2xl border p-4 transition ${
              profile.available
                ? "border-success/30 bg-green-50"
                : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="flex items-center gap-3">
              {profile.available
                ? <ToggleRight className="h-8 w-8 text-success" />
                : <ToggleLeft className="h-8 w-8 text-slate-400" />}
              <div>
                <div className="font-semibold text-brand-navy">
                  {profile.available ? "AVAILABLE" : "UNAVAILABLE"}
                </div>
                <div className="text-xs text-slate-500">Click to toggle</div>
              </div>
            </div>
          </button>
          <div className="mt-4 text-xs text-slate-500">
            Days since last donation: <strong>{profile.days_since_last_donation ?? "—"}</strong>
          </div>
        </motion.div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-brand-navy">Incoming Requests</h3>
            <Link href="/donor/requests" className="text-sm text-brand-red hover:underline">View all</Link>
          </div>
          {incoming.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No active matching requests right now.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {incoming.slice(0, 4).map(r => (
                <li key={r.match_id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3">
                  <div>
                    <div className="text-sm font-medium text-brand-navy">{r.patient_name}</div>
                    <div className="text-xs text-slate-500">{r.hospital_name} · {r.division || ""}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="chip-red">{r.required_blood_group}</span>
                    <span className="chip-orange">Score {r.suitability_score}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-brand-navy">Recent Donations</h3>
            <Link href="/donor/history" className="text-sm text-brand-red hover:underline">View all</Link>
          </div>
          {history.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No completed donations yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {history.slice(0, 4).map((h, i) => (
                <li key={i} className="flex items-center justify-between rounded-xl border border-slate-100 p-3">
                  <div>
                    <div className="text-sm font-medium text-brand-navy">{h.patient_name}</div>
                    <div className="text-xs text-slate-500">{h.hospital} · {formatDate(h.donated_at)}</div>
                  </div>
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color }: any) {
  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-slate-500">{label}</span>
        <Icon className="h-4 w-4 text-brand-red" />
      </div>
      <div className={`mt-2 font-display text-xl font-bold text-brand-navy ${color || ""}`}>{value}</div>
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
