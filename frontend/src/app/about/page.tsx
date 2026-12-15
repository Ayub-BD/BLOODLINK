"use client";
import Reveal from "@/components/ui/Reveal";
import { Droplet, ShieldCheck, HeartHandshake } from "lucide-react";
import PublicLayout from "@/layouts/PublicLayout";

export default function AboutPage() {
  return (
    <PublicLayout>
      <div className="container-mw container-px py-16">
      <Reveal>
        <div className="mx-auto max-w-2xl text-center">
          <span className="chip-red">About BloodLink</span>
          <h1 className="mt-4 font-display text-3xl font-bold text-brand-navy sm:text-4xl">
            Smart Blood Donor Matching &amp; Emergency Management
          </h1>
          <p className="mt-4 text-slate-600">
            BloodLink is a full-stack healthcare platform that connects people who need blood with eligible donors —
            using a real, backend-powered matching algorithm, secure JWT authentication, role-based permissions,
            and a custom admin dashboard.
          </p>
        </div>
      </Reveal>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {[
          { icon: Droplet, title: "Our Mission",
            body: "Make finding compatible blood donors faster, easier, safer, and more organized — without compromising privacy." },
          { icon: ShieldCheck, title: "Privacy First",
            body: "Donor contact information is only shown to authenticated receivers who own a matching request, and only for donors who consented." },
          { icon: HeartHandshake, title: "Real Workflow",
            body: "Every action — registration, request creation, matching, donor response, fulfilment, rating — actually works end-to-end." },
        ].map((c, i) => (
          <Reveal key={c.title} delay={i * 100}>
            <div className="card h-full">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-pink text-brand-red">
                <c.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-brand-navy">{c.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{c.body}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal>
        <div className="mt-16 card">
          <h2 className="font-display text-xl font-semibold text-brand-navy">Privacy Policy &amp; Terms</h2>
          <p className="mt-3 text-sm text-slate-600">
            BloodLink stores user-provided personal information (name, phone, email, blood group, location)
            only for the purpose of donor matching and request fulfilment. Donor contact information is never
            exposed publicly. All endpoints enforce role-based permissions. Admins can review activity logs
            for every status change and follow-up action. The platform uses secure, HTTP-only cookies for JWT
            authentication in production, with CSRF protection.
          </p>
          <p className="mt-3 text-sm text-slate-600">
            This is an educational/demo project. Do not use it for real medical emergencies.
          </p>
        </div>
      </Reveal>
    </div>
    </PublicLayout>
  );
}
