"use client";
import {
  Home, Bus, Utensils, BookOpen, GraduationCap, Wifi, Zap, HeartPulse, Ticket, Shirt, MoreHorizontal,
  Briefcase, Users, Clock, Coins, Coffee, Gift, Plane, Laptop, Smartphone, Dumbbell, Music, Gamepad2,
  Car, Pill, ShoppingBag, PawPrint, Sparkles, PiggyBank, ShieldCheck, Target, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const ICONS: Record<string, LucideIcon> = {
  home: Home, bus: Bus, utensils: Utensils, book: BookOpen, graduation: GraduationCap, wifi: Wifi,
  zap: Zap, heart: HeartPulse, ticket: Ticket, shirt: Shirt, dots: MoreHorizontal, briefcase: Briefcase,
  users: Users, clock: Clock, coins: Coins, coffee: Coffee, gift: Gift, plane: Plane, laptop: Laptop,
  phone: Smartphone, dumbbell: Dumbbell, music: Music, gamepad: Gamepad2, car: Car, pill: Pill,
  shopping: ShoppingBag, pawprint: PawPrint, sparkles: Sparkles, piggy: PiggyBank, shield: ShieldCheck,
  target: Target,
};

export function CategoryIcon({
  icon, color, size = "md", className,
}: { icon: string; color: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const Icon = ICONS[icon] ?? MoreHorizontal;
  const box = size === "sm" ? "h-8 w-8 rounded-[10px]" : size === "lg" ? "h-12 w-12 rounded-2xl" : "h-10 w-10 rounded-xl";
  const ic = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-[18px] w-[18px]";
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center", box, className)}
      style={{ backgroundColor: `${color}1F`, color }}
      aria-hidden
    >
      <Icon className={ic} strokeWidth={2} />
    </span>
  );
}
