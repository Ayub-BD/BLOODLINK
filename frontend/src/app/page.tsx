"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Droplet, Search, HeartHandshake, ShieldCheck, MapPin, Activity,
  MessageSquare, ArrowRight, Phone, Mail, Star,
} from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import AnimatedCounter from "@/components/ui/AnimatedCounter";
import { BloodGroupPill } from "@/components/ui/Badges";
import { BLOOD_GROUPS } from "@/lib/utils";
import PublicLayout from "@/layouts/PublicLayout";

const HOW_STEPS = [
  {
    icon: Search,
    title: "1. Register or Create a Request",
    body: "Donors sign up and verify their blood group. Receivers create a blood request with patient and hospital details.",
  },
  {
    icon: Activity,
    title: "2. Smart Matching Engine",
    body: "Our backend compatibility engine instantly finds eligible donors based on blood group, availability, location, and suitability score.",
  },
  {
    icon: HeartHandshake,
    title: "3. Connect and Coordinate",
    body: "Receivers contact matched donors directly. Donors accept or reject. Admins follow up on delayed responses.",
  },
];

const WHY = [
  { icon: Activity, title: "Smart Blood Matching", body: "Backend-powered matching using the official blood compatibility matrix and weighted scoring." },
  { icon: ShieldCheck, title: "Verified User Accounts", body: "Role-based accounts, secure JWT auth, and admin-verified donor profiles." },
  { icon: Droplet, title: "Emergency Prioritization", body: "Critical, Urgent, and Normal requests are surfaced in priority order to donors and admins." },
  { icon: MapPin, title: "Location-Based Matching", body: "Same district, same division — donors near the patient get higher suitability scores." },
  { icon: HeartHandshake, title: "Donor Availability Tracking", body: "Donors toggle their availability. Unavailable donors are excluded from matching automatically." },
  { icon: MessageSquare, title: "Easy Communication", body: "Contact info is shared only with consent and with the authorized receiver. Privacy is built in." },
];

const BLOOD_INFO: Record<string, string> = {
  "O-": "Universal donor — can donate to anyone. Always in critical demand.",
  "O+": "Can donate to O+, A+, B+, AB+.",
  "A+": "Receives from A+, A-, O+, O-.",
  "A-": "Universal plasma donor. Receives from A- and O-.",
  "B+": "Receives from B+, B-, O+, O-.",
  "B-": "Receives from B- and O-.",
  "AB+": "Universal recipient — can receive any blood group.",
  "AB-": "Receives from AB-, A-, B-, O-. Rare.",
};

const TESTIMONIALS = [
  {
    name: "Karim Uddin",
    role: "Receiver — Dhaka",
    quote: "Within minutes of creating my father's O- critical request, BloodLink surfaced three matched donors. We got blood the same night.",
    rating: 5,
  },
  {
    name: "Nadia Islam",
    role: "Donor — Mirpur",
    quote: "The availability toggle means I only get notified when I'm actually free. The dashboard is clean and the request alerts are clear.",
    rating: 5,
  },
  {
    name: "Dr. Sadia Khan",
    role: "Hospital Coordinator — Chattogram",
    quote: "Admin panel shows us delayed responses so we can call donors directly. It feels like a real product, not a prototype.",
    rating: 5,
  },
];

export default function HomePage() {
  return (
    <PublicLayout>
      <PublicHomeContent />
    </PublicLayout>
  );
}

function PublicHomeContent() {
  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden bg-hero-glow">
        <div className="absolute inset-0 pointer-events-none">
          <motion.div
            aria-hidden
            className="absolute -left-24 top-32 h-72 w-72 rounded-full bg-brand-red/10 blur-3xl"
            animate={{ y: [0, 18, 0] }}
            transition={{ duration: 8, repeat: Infinity }}
          />
          <motion.div
            aria-hidden
            className="absolute right-0 top-10 h-80 w-80 rounded-full bg-brand-navy/5 blur-3xl"
            animate={{ y: [0, -16, 0] }}
            transition={{ duration: 10, repeat: Infinity }}
          />
        </div>

        <div className="container-mw container-px relative py-20 lg:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="chip-red mb-5"
              >
                <Droplet className="h-3 w-3" /> Smart Blood Donor Matching
              </motion.div>
              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="font-display text-4xl font-extrabold leading-tight text-brand-navy sm:text-5xl lg:text-6xl"
              >
                Give Blood. Save Lives. <br />
                <span className="bg-gradient-to-r from-brand-red to-brand-coral bg-clip-text text-transparent">
                  Be Someone&apos;s Hero.
                </span>
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="mt-5 max-w-xl text-lg text-slate-600"
              >
                Connecting blood donors with people who need them. Fast, smart,
                and reliable blood donor matching powered by a real backend
                engine — not just a landing page.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="mt-8 flex flex-wrap gap-3"
              >
                <Link href="/find-blood" className="btn-primary px-6 py-3 text-base">
                  <Search className="h-5 w-5" /> Find Blood
                </Link>
                <Link href="/register?as=donor" className="btn-secondary px-6 py-3 text-base">
                  <Droplet className="h-5 w-5" /> Become a Donor
                </Link>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.5 }}
                className="mt-10 grid max-w-lg grid-cols-3 gap-6"
              >
                <AnimatedCounter to={8} label="Blood Groups" />
                <AnimatedCounter to={120} suffix="d" label="Donation Interval" />
                <AnimatedCounter to={100} suffix="%" label="Privacy-First" />
              </motion.div>
            </div>

            {/* Hero illustration */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative hidden lg:block"
            >
              <div className="relative mx-auto aspect-square w-[440px]">
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-brand-pink via-white to-brand-pink shadow-soft" />
                <motion.div
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 6, repeat: Infinity }}
                >
                  <div className="grid h-40 w-40 place-items-center rounded-full bg-brand-red text-white shadow-glow">
                    <Droplet className="h-20 w-20" strokeWidth={1.5} />
                  </div>
                </motion.div>
                {/* Floating blood group chips */}
                {BLOOD_GROUPS.map((g, i) => {
                  const angle = (i / BLOOD_GROUPS.length) * Math.PI * 2;
                  const radius = 175;
                  const x = Math.cos(angle) * radius;
                  const y = Math.sin(angle) * radius;
                  return (
                    <motion.div
                      key={g}
                      className="absolute left-1/2 top-1/2"
                      style={{ x, y }}
                      animate={{ y: [y, y - 8, y], x: [x, x + 4, x] }}
                      transition={{ duration: 5 + i, repeat: Infinity }}
                    >
                      <BloodGroupPill group={g} />
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="container-mw container-px py-20">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <span className="chip-red">How It Works</span>
            <h2 className="mt-4 font-display text-3xl font-bold text-brand-navy sm:text-4xl">
              Three simple steps from need to donation
            </h2>
            <p className="mt-3 text-slate-600">
              A guided workflow that gets blood to patients fast — without losing the human touch.
            </p>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {HOW_STEPS.map((step, i) => (
            <Reveal key={step.title} delay={i * 120}>
              <div className="card h-full">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-pink text-brand-red">
                  <step.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-brand-navy">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600">{step.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* BLOOD GROUP INFO */}
      <section className="bg-white py-20">
        <div className="container-mw container-px">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <span className="chip-red">Blood Groups</span>
              <h2 className="mt-4 font-display text-3xl font-bold text-brand-navy sm:text-4xl">
                Know the eight blood groups
              </h2>
              <p className="mt-3 text-slate-600">
                Every donation matters. Understanding compatibility helps donors and receivers act faster.
              </p>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {BLOOD_GROUPS.map((g, i) => (
              <Reveal key={g} delay={i * 60}>
                <motion.div
                  whileHover={{ y: -6 }}
                  className="card flex items-center gap-4 transition"
                >
                  <BloodGroupPill group={g} size="lg" />
                  <div>
                    <h3 className="font-display text-lg font-semibold text-brand-navy">
                      Blood Group {g}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600">{BLOOD_INFO[g]}</p>
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE */}
      <section className="container-mw container-px py-20">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <span className="chip-red">Why BloodLink</span>
            <h2 className="mt-4 font-display text-3xl font-bold text-brand-navy sm:text-4xl">
              Built like a real healthcare product
            </h2>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {WHY.map((item, i) => (
            <Reveal key={item.title} delay={i * 80}>
              <motion.div whileHover={{ y: -4 }} className="card h-full">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-pink text-brand-red">
                  <item.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-brand-navy">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600">{item.body}</p>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* STATS */}
      <section className="bg-brand-navy py-16 text-white">
        <div className="container-mw container-px">
          <Reveal>
            <div className="text-center">
              <span className="chip bg-white/10 text-white">Live Platform Stats</span>
              <h2 className="mt-4 font-display text-3xl font-bold sm:text-4xl">
                Real data from the BloodLink backend
              </h2>
              <p className="mt-2 text-white/70 text-sm">
                The numbers below are illustrative for the public homepage.
                Sign in as admin to see live database statistics.
              </p>
            </div>
          </Reveal>
          <div className="mt-10 grid grid-cols-2 gap-6 md:grid-cols-4">
            {[
              { label: "Registered Donors", value: 13, suffix: "" },
              { label: "Blood Requests", value: 4, suffix: "" },
              { label: "Fulfilled Requests", value: 1, suffix: "" },
              { label: "Active Donors", value: 12, suffix: "" },
            ].map((s, i) => (
              <Reveal key={s.label} delay={i * 80}>
                <div className="rounded-2xl bg-white/5 p-6 backdrop-blur-md border border-white/10 text-center">
                  <AnimatedCounter to={s.value} suffix={s.suffix} />
                  <div className="mt-2 text-xs uppercase tracking-wider text-white/70">{s.label}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="container-mw container-px py-20">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <span className="chip-red">Testimonials</span>
            <h2 className="mt-4 font-display text-3xl font-bold text-brand-navy sm:text-4xl">
              Real-feel stories from the BloodLink demo
            </h2>
            <p className="mt-3 text-sm text-slate-500">
              The following testimonials are sample content clearly labelled as demo.
            </p>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <Reveal key={t.name} delay={i * 100}>
              <div className="card h-full">
                <div className="flex items-center gap-1 text-amber-400">
                  {Array.from({ length: t.rating }).map((_, k) => (
                    <Star key={k} className="h-4 w-4 fill-amber-400" />
                  ))}
                </div>
                <p className="mt-4 text-sm text-slate-700 leading-relaxed">“{t.quote}”</p>
                <div className="mt-4 flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-full bg-brand-pink text-brand-red font-bold">
                    {t.name[0]}
                  </div>
                  <div>
                    <div className="font-medium text-brand-navy">{t.name}</div>
                    <div className="text-xs text-slate-500">{t.role}</div>
                  </div>
                </div>
                <span className="mt-3 chip-gray text-[10px]">demo testimonial</span>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-mw container-px pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-red to-brand-red-deep px-8 py-14 text-white shadow-glow sm:px-14">
            <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -bottom-16 -left-12 h-56 w-56 rounded-full bg-brand-navy/20 blur-2xl" />
            <div className="relative max-w-2xl">
              <h3 className="font-display text-3xl font-bold sm:text-4xl">
                Ready to be someone&apos;s hero?
              </h3>
              <p className="mt-3 text-white/85">
                Join BloodLink as a donor or create a blood request today. The smart matching engine runs the moment you submit a request.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/register?as=donor" className="btn bg-white text-brand-red hover:bg-brand-pink px-6 py-3 text-base">
                  Become a Donor <ArrowRight className="h-5 w-5" />
                </Link>
                <Link href="/find-blood" className="btn border border-white/30 bg-transparent text-white hover:bg-white/10 px-6 py-3 text-base">
                  Find Blood Now
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
