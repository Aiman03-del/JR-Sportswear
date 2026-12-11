"use client";
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";

// shadcn/ui Button, themed to the JR Sportswear palette.
const buttonVariants = cva(
  "inline-flex min-w-0 max-w-full flex-wrap items-center justify-center gap-2 whitespace-normal break-words rounded-xl text-center text-[13px] font-bold leading-snug [overflow-wrap:anywhere] transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/25 disabled:pointer-events-none disabled:opacity-50 sm:text-sm [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-brand text-white hover:bg-brand-dark",
        destructive: "bg-accent text-white hover:bg-accent-dark focus-visible:ring-accent/25",
        outline: "border border-black/15 bg-white text-ink hover:bg-sand",
        secondary: "bg-brand-light text-brand hover:bg-brand hover:text-white",
        ghost: "text-ink/70 hover:bg-sand hover:text-ink",
        link: "text-brand underline-offset-4 hover:underline",
      },
      size: {
        default: "min-h-10 h-auto px-3.5 py-2 sm:px-4",
        sm: "min-h-9 h-auto rounded-lg px-3 py-1.5",
        lg: "min-h-11 h-auto px-5 py-2.5 sm:px-6",
        icon: "h-10 w-10 shrink-0 flex-nowrap whitespace-nowrap px-0",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Shows a brand spinner and disables the button while true. */
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, disabled, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading && !asChild ? <Spinner size="sm" className="[&>span]:border-white/30 [&>span]:border-t-white" /> : null}
        {children}
      </Comp>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
