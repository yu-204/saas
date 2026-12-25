"use client";
import * as Primitive from "@radix-ui/react-dialog";
import type { ComponentProps } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
export const Dialog = Primitive.Root,
  DialogTrigger = Primitive.Trigger,
  DialogTitle = Primitive.Title,
  DialogDescription = Primitive.Description;
export function DialogContent({
  className,
  children,
  ...props
}: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay className="fixed inset-0 bg-black/40" />
      <Primitive.Content
        className={cn(
          "fixed left-1/2 top-1/2 w-[90vw] max-w-lg -translate-1/2 rounded-xl bg-white p-6",
          className,
        )}
        {...props}
      >
        {children}
        <Primitive.Close
          className="absolute right-1 top-1 grid size-11 place-items-center"
          aria-label="Close"
        >
          <X />
        </Primitive.Close>
      </Primitive.Content>
    </Primitive.Portal>
  );
}
