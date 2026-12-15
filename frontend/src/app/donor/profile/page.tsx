"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { Save, Upload } from "lucide-react";
import { donorApi } from "@/services/endpoints";
import { BLOOD_GROUPS, DIVISIONS, DISTRICTS_BY_DIVISION } from "@/lib/utils";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function DonorProfilePage() {
  return (
    <ProtectedRoute role="donor">
      <Inner />
    </ProtectedRoute>
  );
}

function Inner() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, watch, setValue } = useForm<any>();

  useEffect(() => {
    donorApi.me().then(p => {
      reset({
        full_name: p.user.full_name,
        email: p.user.email,
        phone: p.user.phone,
        blood_group: p.blood_group,
        division: p.division,
        district: p.district,
        city: p.city,
        address: p.address,
        last_donation_date: p.last_donation_date || "",
        available: p.available,
        consent_contact_sharing: p.consent_contact_sharing,
      });
    }).finally(() => setLoading(false));
  }, [reset]);

  const onSubmit = async (data: any) => {
    setSaving(true);
    try {
      const payload = { ...data };
      // Restructure nested user fields
      payload.full_name = data.full_name;
      payload.email = data.email;
      payload.phone = data.phone;
      if (!payload.last_donation_date) payload.last_donation_date = null;
      await donorApi.updateMe(payload);
      toast.success("Profile updated.");
    } catch (e: any) {
      toast.error(e?.friendlyMessage || "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-sm text-slate-500">Loading profile…</div>;

  const division = watch("division");

  return (
    <div className="max-w-3xl">
      <h2 className="font-display text-xl font-semibold text-brand-navy">My Profile</h2>
      <p className="mt-1 text-sm text-slate-600">Update your details. Changes affect your matching score.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 card space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full Name"><input className="input" {...register("full_name")} /></Field>
          <Field label="Email"><input className="input" type="email" {...register("email")} /></Field>
          <Field label="Phone"><input className="input" {...register("phone")} /></Field>
          <Field label="Blood Group">
            <select className="input" {...register("blood_group")}>
              {BLOOD_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </Field>
          <Field label="Division">
            <select className="input" {...register("division")}
                    onChange={e => { setValue("division", e.target.value); setValue("district", ""); }}>
              {DIVISIONS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="District">
            <select className="input" {...register("district")}>
              {(DISTRICTS_BY_DIVISION[division || ""] || []).map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="City / Area"><input className="input" {...register("city")} /></Field>
          <Field label="Address (optional)"><input className="input" {...register("address")} /></Field>
          <Field label="Last Donation Date"><input className="input" type="date" {...register("last_donation_date")} /></Field>
        </div>

        <label className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm">
          <input type="checkbox" {...register("available")} className="rounded border-slate-300" />
          <span className="text-brand-navy"><strong>Available for matching.</strong> Toggle off to be excluded from new requests.</span>
        </label>

        <label className="flex items-start gap-3 rounded-xl bg-brand-pink p-3 text-xs text-brand-red-deep">
          <input type="checkbox" {...register("consent_contact_sharing")} className="mt-1 rounded" />
          <span>I consent to sharing my contact info with authenticated receivers whose request my profile matches.</span>
        </label>

        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save Changes"}
        </button>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}
