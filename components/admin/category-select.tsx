"use client";
import { AppSelect } from "@/components/ui/app-select";
import { CATEGORIES } from "@/lib/types";

// Reusable category dropdown (admin product form, bulk add, product
// filter) — one file, one component, same AppSelect look everywhere.
export function CategorySelect({
  value,
  onValueChange,
  includeAll = false,
  size = "default",
  className,
  ariaLabel = "Category",
}: {
  value: string;
  onValueChange: (value: string) => void;
  includeAll?: boolean;
  size?: "sm" | "default";
  className?: string;
  ariaLabel?: string;
}) {
  const values = includeAll ? ["All", ...CATEGORIES] : [...CATEGORIES];
  return (
    <AppSelect
      value={value}
      onValueChange={onValueChange}
      aria-label={ariaLabel}
      size={size}
      className={className}
      options={values.map((c) => ({ value: c, label: c }))}
    />
  );
}

export default CategorySelect;
