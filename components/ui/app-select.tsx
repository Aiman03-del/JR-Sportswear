"use client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select";
import { cn } from "@/lib/utils";

// Convenience wrapper around the shadcn Select so every call site is a
// clean one-liner and every dropdown in the shop/admin looks identical.
// Usage:
//   <AppSelect value={v} onValueChange={setV}
//     options={[{ value: "a", label: "Option A" }]} aria-label="Pick one" />

export interface AppSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface AppSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: AppSelectOption[];
  placeholder?: string;
  /** Trigger classes (width, margin…). Height/padding come from `size`. */
  className?: string;
  size?: "sm" | "default";
  disabled?: boolean;
  name?: string;
  id?: string;
  "aria-label"?: string;
}

export function AppSelect({
  value,
  onValueChange,
  options,
  placeholder = "Select…",
  className,
  size = "default",
  disabled,
  name,
  id,
  "aria-label": ariaLabel,
}: AppSelectProps) {
  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled} name={name}>
      <SelectTrigger id={id} size={size} aria-label={ariaLabel} className={cn(className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default AppSelect;
