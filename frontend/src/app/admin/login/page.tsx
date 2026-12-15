"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Droplet, Mail, Lock, ArrowRight, ShieldAlert } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";

const schema = z.object({
  email: z.string().min(1, "Email required"),
  password: z.string().min(1, "Password required"),
});

export default function AdminLoginPage() {
  const { adminLogin } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: any) => {
    setLoading(true);
    try {
      const u = await adminLogin(data.email, data.password);
      toast.success("Welcome, admin.");
      router.push("/admin/dashboard");
    } catch (e: any) {
      toast.error(e.message || "Admin login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center bg-brand-navy p-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl"
      >
        <Link href="/" className="flex items-center gap-2 font-display font-bold text-brand-navy">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-red text-white">
            <Droplet className="h-5 w-5" />
          </span>
          <span className="text-xl">BloodLink</span>
        </Link>

        <div className="mt-6 flex items-center gap-2 rounded-xl bg-brand-pink p-3 text-xs text-brand-red-deep">
          <ShieldAlert className="h-4 w-4" />
          Admin access only. Authenticate with the Django superuser credentials.
        </div>

        <h1 className="mt-6 font-display text-2xl font-bold text-brand-navy">Admin Sign In</h1>
        <p className="mt-1 text-sm text-slate-600">Custom BloodLink admin panel — uses Django superuser auth.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="label">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input className="input pl-10" placeholder="admin@bloodlink.local" {...register("email")} />
            </div>
            {errors.email && <p className="mt-1 text-xs text-danger">{String(errors.email.message)}</p>}
          </div>
          <div>
            <label className="label">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input type="password" className="input pl-10" placeholder="••••••••" {...register("password")} />
            </div>
            {errors.password && <p className="mt-1 text-xs text-danger">{String(errors.password.message)}</p>}
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? "Authenticating…" : <>Sign In to Admin <ArrowRight className="h-4 w-4" /></>}
          </button>
        </form>

        <div className="mt-6 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
          <strong>Demo admin (after <code>python manage.py seed_db</code>):</strong>
          <div className="mt-1">Email: <code>admin@bloodlink.local</code></div>
          <div>Password: <code>bloodlink123</code></div>
        </div>
      </motion.div>
    </div>
  );
}
