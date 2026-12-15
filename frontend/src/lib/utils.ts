import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const BLOOD_GROUPS = ["A+","A-","B+","B-","AB+","AB-","O+","O-"] as const;

export const DIVISIONS = [
  "Dhaka","Chattogram","Rajshahi","Khulna","Barishal","Sylhet","Rangpur","Mymensingh",
] as const;

export const DISTRICTS_BY_DIVISION: Record<string, string[]> = {
  Dhaka: ["Dhaka","Gazipur","Narayanganj","Manikganj","Munshiganj","Narsingdi","Tangail","Kishoreganj","Faridpur","Rajbari","Madaripur","Gopalganj"],
  Chattogram: ["Chattogram","Cox's Bazar","Comilla","Brahmanbaria","Chandpur","Noakhali","Feni","Khagrachhari","Rangamati","Bandarban"],
  Rajshahi: ["Rajshahi","Bogura","Pabna","Natore","Nawabganj","Joypurhat","Naogaon","Sirajganj","Dinajpur","Thakurgaon","Panchagarh"],
  Khulna: ["Khulna","Jessore","Satkhira","Bagerhat","Magura","Jhenaidah","Chuadanga","Kushtia","Meherpur","Narail"],
  Barishal: ["Barishal","Patuakhali","Pirojpur","Barguna","Jhalokati","Bhola"],
  Sylhet: ["Sylhet","Moulvibazar","Habiganj","Sunamganj"],
  Rangpur: ["Rangpur","Dinajpur","Gaibandha","Kurigram","Lalmonirhat","Nilphamari","Panchagarh","Thakurgaon"],
  Mymensingh: ["Mymensingh","Netrokona","Jamalpur","Sherpur"],
};

export const EMERGENCY_META: Record<string, { label: string; color: string; chip: string }> = {
  critical: { label: "Critical", color: "#DC2626", chip: "bg-red-50 text-danger" },
  urgent:   { label: "Urgent",   color: "#F59E0B", chip: "bg-amber-50 text-warning" },
  normal:   { label: "Normal",   color: "#2563EB", chip: "bg-blue-50 text-blue-600" },
};

export const STATUS_META: Record<string, { label: string; chip: string; dot: string }> = {
  pending:    { label: "Pending",    chip: "bg-blue-50 text-blue-600",       dot: "bg-blue-500" },
  fulfilled:  { label: "Fulfilled",  chip: "bg-green-50 text-success",      dot: "bg-success" },
  cancelled:  { label: "Cancelled",  chip: "bg-slate-100 text-slate-600",   dot: "bg-slate-400" },
};

export function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "2-digit", month: "short", year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-GB", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function timeAgo(iso?: string | null): string {
  if (!iso) return "—";
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
