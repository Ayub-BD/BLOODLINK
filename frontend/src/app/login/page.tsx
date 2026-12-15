"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Droplet, Mail, Lock, ArrowRight, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { authApi } from "@/services/endpoints";

const schema = z.object({
  email: z.string().min(1, "Email or phone is required"),
  password: z.string().min(1, "Password is required"),
});
type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-slate-500">Loading…</div>}>
      <LoginInner />
    </Suspense>
  );
}

function LoginInner() {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const user = await login(data.email, data.password);
      toast.success(`Welcome back, ${user.full_name || user.email}!`);
      if (next) {
        router.push(next);
        return;
      }
      if (user.role === "donor") router.push("/donor");
      else if (user.role === "receiver") router.push("/receiver");
      else if (user.is_staff || user.is_superuser) router.push("/admin/dashboard");
      else router.push("/");
    } catch (e: any) {
      toast.error(e.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-brand-red to-brand-red-deep p-12 text-white">
        <Link href="/" className="flex items-center gap-2 font-display font-bold text-lg">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
            <Droplet className="h-5 w-5" />
          </span>
          BloodLink
        </Link>
        <div>
          <h2 className="font-display text-4xl font-bold leading-tight">
            Every Drop <br />Connects a Life.
          </h2>
          <p className="mt-4 text-white/85 max-w-md">
            Sign in to manage your donations, create blood requests, and connect with verified donors.
          </p>
          <ul className="mt-8 space-y-3 text-white/85 text-sm">
            <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> JWT-secured, role-based access</li>
            <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Privacy-first contact sharing</li>
            <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Real-time matching alerts</li>
          </ul>
        </div>
        <p className="text-xs text-white/60">© {new Date().getFullYear()} BloodLink</p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <Link href="/" className="flex items-center gap-2 font-display font-bold text-brand-navy lg:hidden mb-8">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-red text-white">
              <Droplet className="h-5 w-5" />
            </span>
            BloodLink
          </Link>

          <h1 className="font-display text-2xl font-bold text-brand-navy">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-600">Sign in to continue to your dashboard.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
            <div>
              <label className="label">Email or Phone</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input className="input pl-10" placeholder="you@email.com or +8801..." {...register("email")} />
              </div>
              {errors.email && <p className="mt-1 text-xs text-danger">{errors.email.message}</p>}
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input type="password" className="input pl-10" placeholder="••••••••" {...register("password")} />
              </div>
              {errors.password && <p className="mt-1 text-xs text-danger">{errors.password.message}</p>}
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-slate-600">
                <input type="checkbox" className="rounded border-slate-300" /> Remember me
              </label>
              <button type="button" onClick={() => toast.info("Use the password reset flow from the login page.")}
                      className="text-brand-red hover:underline">
                Forgot password?
              </button>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
              {loading ? "Signing in…" : <>Sign In <ArrowRight className="h-4 w-4" /></>}
            </button>
          </form>

          <div className="mt-6 text-sm text-slate-600 text-center">
            Don&apos;t have an account?{" "}
            <Link href="/register?as=donor" className="font-semibold text-brand-red hover:underline">Register as Donor</Link>{" "}
            or{" "}
            <Link href="/register?as=receiver" className="font-semibold text-brand-red hover:underline">Receiver</Link>
          </div>

          <div className="mt-6 rounded-xl bg-brand-pink p-4 text-xs text-brand-red-deep">
            <strong>Demo logins (after running <code>python manage.py seed_db</code>):</strong>
            <div className="mt-1">Donor: <code>arif.donor@demo.bloodlink</code> / <code>bloodlink123</code></div>
            <div>Receiver: <code>karim.receiver@demo.bloodlink</code> / <code>bloodlink123</code></div>
            <div>Admin: <code>admin@bloodlink.local</code> / <code>bloodlink123</code></div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
