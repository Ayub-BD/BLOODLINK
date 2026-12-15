"use client";
import Link from "next/link";
import { useState } from "react";
import { Menu, X, Droplet, LogIn, UserPlus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/find-blood", label: "Find Blood" },
  { href: "/register?as=donor", label: "Become a Donor" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export default function PublicNavbar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50">
      <div className="glass border-b border-white/60">
        <nav className="container-mw container-px flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-display font-bold text-brand-navy">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-red text-white shadow-glow">
              <Droplet className="h-5 w-5" />
            </span>
            <span className="text-lg tracking-tight">BloodLink</span>
          </Link>

          <ul className="hidden items-center gap-1 lg:flex">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded-full px-3 py-2 text-sm font-medium text-brand-navy/80 transition hover:bg-brand-pink hover:text-brand-red"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden items-center gap-2 lg:flex">
            <Link href="/login" className="btn-ghost">
              <LogIn className="h-4 w-4" /> Login
            </Link>
            <Link href="/register?as=donor" className="btn-primary">
              <UserPlus className="h-4 w-4" /> Get Started
            </Link>
          </div>

          <button
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-brand-navy lg:hidden"
            onClick={() => setOpen(o => !o)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </nav>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden overflow-hidden border-t border-slate-100 bg-white"
            >
              <div className="container-mw container-px py-4">
                <ul className="flex flex-col gap-1">
                  {NAV.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="block rounded-xl px-3 py-2.5 text-sm font-medium text-brand-navy/80 hover:bg-brand-pink"
                        onClick={() => setOpen(false)}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex gap-2">
                  <Link href="/login" className="btn-secondary flex-1" onClick={() => setOpen(false)}>
                    <LogIn className="h-4 w-4" /> Login
                  </Link>
                  <Link href="/register?as=donor" className="btn-primary flex-1" onClick={() => setOpen(false)}>
                    <UserPlus className="h-4 w-4" /> Get Started
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
