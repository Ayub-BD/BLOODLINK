"use client";
import Link from "next/link";
import { Search, Droplet, HeartHandshake, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import Reveal from "@/components/ui/Reveal";
import PublicLayout from "@/layouts/PublicLayout";

export default function FindBloodPage() {
  return (
    <PublicLayout>
      <div className="container-mw container-px py-16">
      <Reveal>
        <div className="mx-auto max-w-2xl text-center">
          <span className="chip-red">Find Blood</span>
          <h1 className="mt-4 font-display text-3xl font-bold text-brand-navy sm:text-4xl">
            How BloodLink finds donors for you
          </h1>
          <p className="mt-3 text-slate-600">
            The smart matching engine runs the moment you create a blood request as a registered receiver.
            You get a ranked list of compatible, available, consenting donors — with their contact information.
          </p>
        </div>
      </Reveal>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {[
          { icon: HeartHandshake, title: "Register as Receiver",
            body: "Create a receiver account in under a minute with just your name, email, phone, and password.",
            cta: "/register?as=receiver", ctaLabel: "Register as Receiver" },
          { icon: Search, title: "Create a Blood Request",
            body: "Provide the patient name, required blood group, hospital, and emergency level.",
            cta: "/receiver/new-request", ctaLabel: "Create a Blood Request" },
          { icon: Droplet, title: "View Ranked Donors",
            body: "Our backend compatibility engine instantly returns ranked donors with a suitability score, distance, and contact info.",
            cta: "/login", ctaLabel: "Sign In to Continue" },
        ].map((c, i) => (
          <Reveal key={c.title} delay={i * 100}>
            <motion.div whileHover={{ y: -4 }} className="card h-full">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-pink text-brand-red">
                <c.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-brand-navy">{c.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{c.body}</p>
              <Link href={c.cta} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-red hover:underline">
                {c.ctaLabel} <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>
          </Reveal>
        ))}
      </div>

      <Reveal>
        <div className="mt-16 rounded-3xl bg-brand-navy p-8 text-center text-white">
          <h3 className="font-display text-2xl font-bold">Why contact information stays private</h3>
          <p className="mt-2 text-white/80 max-w-2xl mx-auto">
            Donor phone numbers and emails are never exposed publicly. They are returned only to the
            authenticated receiver who owns a request, and only for donors who consented to contact
            sharing. Admins can see contact info for the delayed-response workflow.
          </p>
        </div>
      </Reveal>
    </div>
    </PublicLayout>
  );
}
