"use client";
import * as DM from "@radix-ui/react-dropdown-menu";
import { cn } from "@/lib/utils";

export const Dropdown = DM.Root;
export const DropdownTrigger = DM.Trigger;

export function DropdownContent({ className, children, align = "end" }: { className?: string; children: React.ReactNode; align?: "start" | "end" | "center" }) {
  return (
    <DM.Portal>
      <DM.Content
        align={align}
        sideOffset={8}
        className={cn("z-50 min-w-[180px] rounded-2xl border border-line bg-card p-1.5 shadow-lift data-[state=open]:animate-[modalIn_.15s_ease]", className)}
      >
        {children}
      </DM.Content>
    </DM.Portal>
  );
}

export function DropdownItem({ className, danger, ...props }: DM.DropdownMenuItemProps & { danger?: boolean }) {
  return (
    <DM.Item
      className={cn(
        "flex cursor-pointer select-none items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-sm outline-none transition-colors data-[highlighted]:bg-muted",
        danger ? "text-danger" : "text-fg",
        className,
      )}
      {...props}
    />
  );
}
