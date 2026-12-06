"use client";
import { useEffect } from "react";
import { Toaster } from "sonner";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "@/lib/auth";
import { ConfirmHost } from "@/components/ui/confirm";
import { useFinance } from "@/lib/store";
import { TooltipProvider } from "@radix-ui/react-tooltip";

function ThemeSync() {
  const theme = useFinance((s) => s.preferences.theme);
  useEffect(() => {
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      document.documentElement.classList.toggle("dark", dark);
    };
    localStorage.setItem("campus-budget:theme", theme);
    apply();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);
  return null;
}

function ServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={150}>
        <AuthProvider>
          <ThemeSync />
          <ServiceWorker />
          {children}
          <ConfirmHost />
          <Toaster
            position="top-center"
            toastOptions={{
              classNames: {
                toast: "!rounded-2xl !border !border-line !bg-card !text-fg !shadow-lift !font-sans",
                description: "!text-sub",
                actionButton: "!bg-primary !text-white !rounded-lg",
              },
            }}
          />
        </AuthProvider>
      </TooltipProvider>
    </MotionConfig>
  );
}
