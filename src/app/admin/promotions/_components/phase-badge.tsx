import { cn } from "@/lib/utils";
import type { PromotionPhase } from "@/server/shared/pricing";

const TONES: Record<PromotionPhase, string> = {
  DRAFT: "bg-neutral-100 text-neutral-700 border-neutral-200",
  UPCOMING: "bg-amber-50 text-amber-800 border-amber-200",
  RUNNING: "bg-blue-50 text-blue-800 border-blue-200",
  ENDED: "bg-green-50 text-green-800 border-green-200",
  CANCELLED: "bg-red-50 text-red-800 border-red-200",
};

/** Nhãn giai đoạn của chương trình khuyến mãi (có chữ, không chỉ dùng màu — NFR-12). */
export function PhaseBadge({ phase, label }: { phase: PromotionPhase; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-full border px-2 text-xs font-medium",
        TONES[phase],
      )}
    >
      {label}
    </span>
  );
}
