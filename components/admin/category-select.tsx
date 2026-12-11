"use client";
import { AppSelect } from "@/components/ui/app-select";
import { useCategories } from "@/lib/use-categories";

// Reusable category dropdown (admin product form, bulk add, product
// filter) — categories come from the database (Admin > Categories),
// falling back to built-in defaults until the table exists.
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
  const categories = useCategories();
  const names = categories.map((c) => c.name);
  // Keep a product's existing category selectable even if it was
  // renamed/deleted in Admin > Categories.
  if (value && value !== "All" && !names.includes(value)) names.push(value);
  const values = includeAll ? ["All", ...names] : names;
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
