import Link from "next/link";
import { Droplet, Github, Twitter, Linkedin, Facebook, Mail, Phone, MapPin } from "lucide-react";

export default function PublicFooter() {
  return (
    <footer className="mt-24 border-t border-slate-100 bg-white">
      <div className="container-mw container-px py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="flex items-center gap-2 font-display font-bold text-brand-navy">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-red text-white">
                <Droplet className="h-5 w-5" />
              </span>
              <span className="text-lg">BloodLink</span>
            </Link>
            <p className="mt-4 text-sm text-slate-600 max-w-xs">
              Every Drop Connects a Life. BloodLink is a smart blood donor
              matching platform that helps people find compatible donors — fast,
              verified, and reliable.
            </p>
            <div className="mt-5 flex gap-3">
              {[Twitter, Facebook, Linkedin, Github].map((Icon, i) => (
                <a key={i} href="#" aria-label="social"
                   className="grid h-9 w-9 place-items-center rounded-full border border-slate-200 text-brand-navy hover:border-brand-red hover:text-brand-red transition">
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-brand-navy">
              Important Links
            </h4>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li><Link href="/find-blood" className="hover:text-brand-red">Find Blood</Link></li>
              <li><Link href="/register?as=donor" className="hover:text-brand-red">Become a Donor</Link></li>
              <li><Link href="/how-it-works" className="hover:text-brand-red">How It Works</Link></li>
              <li><Link href="/about" className="hover:text-brand-red">About Us</Link></li>
              <li><Link href="/admin/login" className="hover:text-brand-red">Admin Login</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-brand-navy">
              Legal
            </h4>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li><Link href="/about" className="hover:text-brand-red">Privacy Policy</Link></li>
              <li><Link href="/about" className="hover:text-brand-red">Terms &amp; Conditions</Link></li>
              <li><Link href="/contact" className="hover:text-brand-red">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-brand-navy">
              Contact
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 text-brand-red" />
                <span>Dhaka, Bangladesh</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-brand-red" />
                <a href="mailto:support@bloodlink.local" className="hover:text-brand-red">support@bloodlink.local</a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-brand-red" />
                <span>+880 1700-000000</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-100 pt-6 flex flex-col items-center justify-between gap-3 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} BloodLink. All rights reserved.</p>
          <p>Made with care for patients, donors, and healthcare heroes.</p>
        </div>
      </div>
    </footer>
  );
}
