"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Mail, Phone, MapPin, Send } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import PublicLayout from "@/layouts/PublicLayout";

export default function ContactPage() {
  return (
    <PublicLayout>
      <ContactInner />
    </PublicLayout>
  );
}

function ContactInner() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      toast.success("Thanks! Your message has been received (demo).");
      setName(""); setEmail(""); setMessage("");
    }, 800);
  };

  return (
    <div className="container-mw container-px py-16">
      <Reveal>
        <div className="mx-auto max-w-2xl text-center">
          <span className="chip-red">Contact</span>
          <h1 className="mt-4 font-display text-3xl font-bold text-brand-navy sm:text-4xl">We&apos;d love to hear from you</h1>
        </div>
      </Reveal>

      <div className="mt-12 grid gap-8 lg:grid-cols-3">
        <div className="space-y-4">
          {[
            { icon: Mail, title: "Email", value: "support@bloodlink.local" },
            { icon: Phone, title: "Phone", value: "+880 1700-000000" },
            { icon: MapPin, title: "Location", value: "Dhaka, Bangladesh" },
          ].map(c => (
            <div key={c.title} className="card flex items-center gap-4">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-pink text-brand-red">
                <c.icon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-slate-500">{c.title}</div>
                <div className="font-medium text-brand-navy">{c.value}</div>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={onSubmit} className="card lg:col-span-2 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Name</label>
              <input className="input" value={name} onChange={e => setName(e.target.value)} required />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
          </div>
          <div>
            <label className="label">Message</label>
            <textarea className="input min-h-[140px]" value={message} onChange={e => setMessage(e.target.value)} required />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? "Sending…" : <>Send Message <Send className="h-4 w-4" /></>}
          </button>
          <p className="text-xs text-slate-500">
            This is a demo contact form — submissions are not stored or emailed.
          </p>
        </form>
      </div>
    </div>
  );
}
