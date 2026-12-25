import type { ComponentProps } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";
const button = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-forest px-5 font-medium text-white hover:bg-forest/90 focus-visible:outline-2 focus-visible:outline-offset-4",
);
export function Button({
  asChild,
  className,
  ...props
}: ComponentProps<"button"> & { asChild?: boolean }) {
  const Tag = asChild ? Slot : "button";
  return <Tag className={cn(button(), className)} {...props} />;
}
export function Card({ className, ...props }: ComponentProps<"article">) {
  return (
    <article
      className={cn(
        "overflow-hidden rounded-xl border border-line bg-white",
        className,
      )}
      {...props}
    />
  );
}
export function Badge({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md bg-sage px-2.5 py-1 text-xs font-medium text-forest",
        className,
      )}
      {...props}
    />
  );
}
export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "min-h-11 rounded-md border border-secondary px-3 focus-visible:outline-forest",
        className,
      )}
      {...props}
    />
  );
}
