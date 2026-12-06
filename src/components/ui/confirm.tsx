"use client";
import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { create } from "zustand";
import { AlertTriangle } from "lucide-react";
import { Button } from "./button";

interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: "danger" | "primary";
}

interface ConfirmState extends ConfirmOptions {
  open: boolean;
  resolve?: (v: boolean) => void;
}

const useConfirmStore = create<ConfirmState>(() => ({ open: false, title: "", description: "" }));

/** Promise-based confirmation for destructive actions. */
export function confirmAction(opts: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => useConfirmStore.setState({ ...opts, open: true, resolve }));
}

export function ConfirmHost() {
  const s = useConfirmStore();
  const close = (v: boolean) => {
    s.resolve?.(v);
    useConfirmStore.setState({ open: false, resolve: undefined });
  };
  return (
    <AlertDialog.Root open={s.open} onOpenChange={(o) => !o && close(false)}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-[60] bg-slate-950/40 backdrop-blur-[2px] data-[state=open]:animate-[fadeIn_.18s_ease]" />
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-[60] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-[24px] border border-line bg-card p-6 shadow-2xl focus:outline-none data-[state=open]:animate-[modalIn_.22s_cubic-bezier(.22,1,.36,1)]">
          <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-2xl ${s.tone === "primary" ? "bg-primary/10 text-primary" : "bg-danger/10 text-danger"}`}>
            <AlertTriangle className="h-5 w-5" />
          </div>
          <AlertDialog.Title className="text-lg font-semibold tracking-tight text-fg">{s.title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-1.5 text-sm leading-relaxed text-sub">{s.description}</AlertDialog.Description>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <AlertDialog.Cancel asChild>
              <Button variant="outline" onClick={() => close(false)}>Болих</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button variant={s.tone === "primary" ? "primary" : "danger"} onClick={() => close(true)}>
                {s.confirmLabel ?? "Устгах"}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
