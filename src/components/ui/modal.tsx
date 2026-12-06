"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { Drawer } from "vaul";
import { X } from "lucide-react";
import { useIsDesktop } from "@/hooks/use-media";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  size?: "md" | "lg";
}

/** Dialog on desktop, native-feeling bottom sheet on mobile. */
export function Modal({ open, onOpenChange, title, description, children, className, size = "md" }: ModalProps) {
  const desktop = useIsDesktop();
  if (desktop) {
    return (
      <Dialog.Root open={open} onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-[2px] data-[state=open]:animate-[fadeIn_.18s_ease] data-[state=closed]:animate-[fadeOut_.15s_ease]" />
          <Dialog.Content
            className={cn(
              "fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[24px] border border-line bg-card p-6 shadow-2xl focus:outline-none data-[state=open]:animate-[modalIn_.22s_cubic-bezier(.22,1,.36,1)]",
              size === "lg" ? "max-w-2xl" : "max-w-lg",
              className,
            )}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-lg font-semibold tracking-tight text-fg">{title}</Dialog.Title>
                {description ? <Dialog.Description className="mt-1 text-sm text-sub">{description}</Dialog.Description> : <Dialog.Description className="sr-only">{title}</Dialog.Description>}
              </div>
              <Dialog.Close className="rounded-[10px] p-1.5 text-sub transition-colors hover:bg-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50" aria-label="Хаах">
                <X className="h-5 w-5" />
              </Dialog.Close>
            </div>
            {children}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    );
  }
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} repositionInputs={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-slate-950/40" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[94dvh] flex-col rounded-t-[28px] border-t border-line bg-card focus:outline-none">
          <div className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-line" />
          <div className="px-5 pb-2 pt-4">
            <Drawer.Title className="text-lg font-semibold tracking-tight text-fg">{title}</Drawer.Title>
            {description ? <Drawer.Description className="mt-1 text-sm text-sub">{description}</Drawer.Description> : <Drawer.Description className="sr-only">{title}</Drawer.Description>}
          </div>
          <div className={cn("overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-2", className)}>{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
