import { statusLabel, type OrderStatus } from "@/lib/types";

const STYLES: Record<OrderStatus, { chip: string; dot: string }> = {
  pending: { chip: "bg-amber-50 text-amber-800 ring-amber-200", dot: "bg-amber-500" },
  confirmed: { chip: "bg-blue-50 text-blue-800 ring-blue-200", dot: "bg-blue-500" },
  shipped: { chip: "bg-violet-50 text-violet-800 ring-violet-200", dot: "bg-violet-500" },
  delivered: { chip: "bg-green-50 text-green-800 ring-green-200", dot: "bg-green-500" },
  cancelled: { chip: "bg-red-50 text-red-700 ring-red-200", dot: "bg-red-500" },
};

export default function StatusBadge({ status }: { status: OrderStatus }) {
  const s = STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${s.chip}`}
    >
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {statusLabel(status)}
    </span>
  );
}
