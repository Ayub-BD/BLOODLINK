"use client";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export default function StarRating({
  value,
  size = 16,
  onChange,
  readOnly = false,
  className,
}: {
  value: number;
  size?: number;
  onChange?: (v: number) => void;
  readOnly?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={readOnly}
          onClick={() => onChange?.(n)}
          className={cn(
            "transition",
            !readOnly && "hover:scale-110 cursor-pointer",
            readOnly && "cursor-default"
          )}
          aria-label={`${n} star`}
        >
          <Star
            style={{ width: size, height: size }}
            className={cn(
              n <= Math.round(value) ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-200"
            )}
          />
        </button>
      ))}
    </div>
  );
}
