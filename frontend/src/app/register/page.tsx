"use client";
import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Droplet, ArrowRight, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import { authApi } from "@/services/endpoints";
import { BLOOD_GROUPS, DIVISIONS, DISTRICTS_BY_DIVISION } from "@/lib/utils";

const donorSchema = z.object({
  full_name: z.string().min(2, "Full name required"),
  email: z.string().email("Valid email required"),
  phone: z.string().min(6, "Phone required"),
  password: z.string().min(8, "Min 8 characters"),
  password2: z.string().min(8, "Min 8 characters"),
  blood_group: z.string().refine(v => BLOOD_GROUPS.includes(v as any), "Invalid blood group"),
  division: z.string().min(1, "Required"),
  district: z.string().min(1, "Required"),
  city: z.string().optional(),
  address: z.string().optional(),
  last_donation_date: z.string().optional(),
  available: z.boolean().default(true),
  consent_contact_sharing: z.literal(true, { errorMap: () => ({ message: "Consent required" }) }),
});

const receiverSchema = z.object({
  full_name: z.string().min(2, "Full name required"),
  email: z.string().email("Valid email required"),
  phone: z.string().min(6, "Phone required"),
  password: z.string().min(8, "Min 8 characters"),
  password2: z.string().min(8, "Min 8 characters"),
}).refine(d => d.password === d.password2, {
  message: "Passwords do not match", path: ["password2"],
});

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-slate-500">Loading…</div>}>
      <RegisterInner />
    </Suspense>
  );
}

function RegisterInner() {
  const params = useSearchParams();
  const router = useRouter();
  const [as, setAs] = useState<"donor" | "receiver">("donor");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = params.get("as");
    if (q === "receiver") setAs("receiver");
    else setAs("donor");
  }, [params]);

  const isDonor = as === "donor";
  const form = useForm<any>({
    resolver: zodResolver(isDonor ? donorSchema : receiverSchema),
    defaultValues: { available: true, consent_contact_sharing: false },
  });
  const { register, handleSubmit, watch, formState: { errors }, setValue } = form;
  const division = watch("division");

  const onSubmit = async (data: any) => {
    setLoading(true);
    try {
      const payload = { ...data };
      if (!payload.last_donation_date) delete payload.last_donation_date;
      if (isDonor) {
        if (payload.password !== payload.password2) {
          toast.error("Passwords do not match.");
          setLoading(false);
          return;
        }
        

        const u = await authApi.registerDonor(payload);
        if (typeof window !== "undefined") {
          window.localStorage.setItem("bloodlink_access", u.access);
          window.localStorage.setItem("bloodlink_refresh", u.refresh);
        }
        toast.success("Welcome to BloodLink!");
        router.push("/donor");
      } else {
        const u = await authApi.registerReceiver(payload);
        if (typeof window !== "undefined") {
          window.localStorage.setItem("bloodlink_access", u.access);
          window.localStorage.setItem("bloodlink_refresh", u.refresh);
        }
        toast.success("Welcome to BloodLink!");
        router.push("/receiver");
      }
    } catch (e: any) {
      const data = e?.response?.data as Record<string, any> | undefined;
      const firstVal = data ? Object.values(data)[0] : undefined;
      const msg = data?.detail
        || (Array.isArray(firstVal) ? firstVal[0] : typeof firstVal === "string" ? firstVal : null)
        || "Registration failed.";
      toast.error(String(msg));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between bg-brand-navy p-12 text-white">
        <Link href="/" className="flex items-center gap-2 font-display font-bold text-lg">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-red">
            <Droplet className="h-5 w-5" />
          </span>
          BloodLink
        </Link>
        <div>
          <h2 className="font-display text-4xl font-bold">
            {isDonor ? "Become a Donor." : "Find Blood. Save Lives."}
          </h2>
          <p className="mt-4 text-white/80 max-w-md">
            {isDonor
              ? "Join thousands of donors who help save lives every day. Your compatibility is matched automatically with people in need."
              : "Create an account to submit blood requests and connect with matched, consenting donors near you."}
          </p>
        </div>
        <p className="text-xs text-white/60">© {new Date().getFullYear()} BloodLink</p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-2xl">
          <Link href="/" className="flex items-center gap-2 font-display font-bold text-brand-navy lg:hidden mb-8">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-red text-white">
              <Droplet className="h-5 w-5" />
            </span>
            BloodLink
          </Link>

          <div className="flex gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setAs("donor")}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${as === "donor" ? "bg-white text-brand-navy shadow-sm" : "text-slate-500"}`}
            >Register as Donor</button>
            <button
              type="button"
              onClick={() => setAs("receiver")}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${as === "receiver" ? "bg-white text-brand-navy shadow-sm" : "text-slate-500"}`}
            >Register as Receiver</button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full Name" error={errors.full_name?.message}>
                <input className="input" {...register("full_name")} placeholder="Your name" />
              </Field>
              <Field label="Email" error={errors.email?.message}>
                <input className="input" type="email" {...register("email")} placeholder="you@email.com" />
              </Field>
              <Field label="Phone" error={errors.phone?.message}>
                <input className="input" {...register("phone")} placeholder="+8801..." />
              </Field>
              <Field label="Password" error={errors.password?.message}>
                <input className="input" type="password" {...register("password")} placeholder="••••••••" />
              </Field>
              <Field label="Confirm Password" error={errors.password2?.message}>
                <input className="input" type="password" {...register("password2")} placeholder="Repeat password" />
              </Field>
            </div>

            {isDonor && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Blood Group" error={errors.blood_group?.message}>
                  <select className="input" {...register("blood_group")}>
                    <option value="">Select…</option>
                    {BLOOD_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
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
                <Field label="City / Area">
                  <input className="input" {...register("city")} placeholder="Mohakhali, Dhaka" />
                </Field>
                <Field label="Last Donation Date (optional)">
                  <input className="input" type="date" {...register("last_donation_date")} />
                </Field>
                <Field label="Address (optional)">
                  <input className="input" {...register("address")} placeholder="House, road, etc." />
                </Field>
              </div>
            )}

            {isDonor && (
              <label className="flex items-start gap-3 rounded-xl bg-brand-pink p-4 text-sm text-brand-red-deep">
                <input type="checkbox" {...register("consent_contact_sharing")} className="mt-1 rounded border-brand-red/40" />
                <span>
                  I consent to sharing my contact information with authenticated receivers whose blood request
                  my profile matches. My information will never be shown publicly.
                </span>
              </label>
            )}

            {errors.consent_contact_sharing && (
              <p className="text-xs text-danger">{(errors.consent_contact_sharing as any)?.message}</p>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
              {loading ? "Creating account…" : <>Create Account <ArrowRight className="h-4 w-4" /></>}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-brand-red hover:underline">Sign in</Link>
          </p>
        </motion.div>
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
