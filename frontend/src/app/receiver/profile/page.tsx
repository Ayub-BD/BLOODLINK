"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { Save } from "lucide-react";
import { receiverApi } from "@/services/endpoints";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function ReceiverProfilePage() {
  return (
    <ProtectedRoute role="receiver">
      <Inner />
    </ProtectedRoute>
  );
}

function Inner() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset } = useForm<any>();

  useEffect(() => {
    receiverApi.me().then(p => {
      reset({
        full_name: p.user.full_name,
        email: p.user.email,
        phone: p.user.phone,
        address: p.address,
      });
    }).finally(() => setLoading(false));
  }, [reset]);

  const onSubmit = async (data: any) => {
    setSaving(true);
    try {
      await receiverApi.updateMe(data);
      toast.success("Profile updated.");
    } catch (e: any) {
      toast.error(e?.friendlyMessage || "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-sm text-slate-500">Loading profile…</div>;

  return (
    <div className="max-w-2xl">
      <h2 className="font-display text-xl font-semibold text-brand-navy">My Profile</h2>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 card space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full Name"><input className="input" {...register("full_name")} /></Field>
          <Field label="Email"><input className="input" type="email" {...register("email")} /></Field>
          <Field label="Phone"><input className="input" {...register("phone")} /></Field>
          <Field label="Address"><input className="input" {...register("address")} /></Field>
        </div>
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
