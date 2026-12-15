"use client";
import Reveal from "@/components/ui/Reveal";
import { Activity, Search, HeartHandshake, ShieldCheck, MapPin } from "lucide-react";
import PublicLayout from "@/layouts/PublicLayout";

export default function HowItWorksPage() {
  return (
    <PublicLayout>
      <div className="container-mw container-px py-16">
      <Reveal>
        <div className="mx-auto max-w-2xl text-center">
          <span className="chip-red">How It Works</span>
          <h1 className="mt-4 font-display text-3xl font-bold text-brand-navy sm:text-4xl">
            From request to donation — a guided journey
          </h1>
        </div>
      </Reveal>

      <div className="mt-12 space-y-8">
        {[
          { icon: Search, title: "1. Register or create a request",
            body: "Donors register with their blood group, location, availability, and donation history. Receivers register with their contact details." },
          { icon: Activity, title: "2. Smart matching engine runs on the backend",
            body: "When a receiver submits a request, our Django backend filters all donors using the official blood compatibility matrix, then applies weighted scoring: exact blood group (+40), compatible (+25), same location (+30), nearby (+20), available (+20), donation interval completed (+10). Ties break by earlier registration date." },
          { icon: HeartHandshake, title: "3. Donors are notified and respond",
            body: "Eligible donors see incoming requests on their dashboard, with critical requests highlighted. They accept or reject — responses are tracked. Admins follow up on delayed responses." },
          { icon: ShieldCheck, title: "4. Contact and coordinate",
            body: "Receivers contact matched, consenting donors directly. After donation, the receiver leaves a 1–5 star rating, which feeds the donor's aggregate rating." },
        ].map((s, i) => (
          <Reveal key={s.title} delay={i * 100}>
            <div className="card flex items-start gap-5">
              <div className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-xl bg-brand-pink text-brand-red">
                <s.icon className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-brand-navy">{s.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{s.body}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal>
        <div className="mt-16 grid gap-4 sm:grid-cols-3">
          {[
            { label: "Critical Priority", value: "Red", color: "#DC2626" },
            { label: "Urgent Priority", value: "Amber", color: "#F59E0B" },
            { label: "Normal Priority", value: "Blue", color: "#2563EB" },
          ].map(p => (
            <div key={p.label} className="card flex items-center gap-4">
              <span className="h-4 w-4 rounded-full" style={{ background: p.color }} />
              <div>
                <div className="font-display font-semibold text-brand-navy">{p.label}</div>
                <div className="text-xs text-slate-500">Visual indicator: {p.value}</div>
              </div>
            </div>
          ))}
        </div>
      </Reveal>
    </div>
    </PublicLayout>
  );
}
