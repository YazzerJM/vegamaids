import { cn } from "@/lib/utils";
import { STATUS_LABEL, type QuoteStatus } from "@/app/cotizador/catalog";

export const STATUS_STYLE: Record<QuoteStatus, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  SENT: "bg-sky-100 text-sky-800",
  ACCEPTED: "bg-amber-100 text-amber-800",
  PAID: "bg-emerald-100 text-emerald-800",
  CANCELLED: "bg-red-100 text-red-700 line-through",
};

export default function StatusBadge({ status, className }: { status: QuoteStatus; className?: string }) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_STYLE[status], className)}>
      {STATUS_LABEL[status].es}
    </span>
  );
}
