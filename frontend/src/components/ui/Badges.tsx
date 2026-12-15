"use client";
import { cn } from "@/lib/utils";
import { EMERGENCY_META, STATUS_META } from "@/lib/utils";

export function EmergencyBadge({ level, className }: { level: string; className?: string }) {
  const meta = EMERGENCY_META[level] || EMERGENCY_META.normal;
  return (
    <span className={cn("chip", meta.chip, className)}>
      <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
      {meta.label}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const meta = STATUS_META[status] || STATUS_META.pending;
  return (
    <span className={cn("chip", meta.chip, className)}>
      <span className={cn("inline-block h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

export function BloodGroupPill({
  group,
  size = "md",
  className,
}: { group: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const sizes = {
    sm: "h-8 min-w-8 px-2 text-xs",
    md: "h-12 min-w-12 px-3 text-lg",
    lg: "h-16 min-w-16 px-4 text-2xl",
  };
  return (
    <div
      className={cn(
        "grid place-items-center rounded-xl font-display font-bold border border-brand-red/20 bg-gradient-to-br from-brand-pink to-white text-brand-red-deep shadow-sm",
        sizes[size],
        className
      )}
    >
      {group}
    </div>
  );
}
