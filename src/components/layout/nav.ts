import { LayoutGrid, ArrowLeftRight, PieChart, BarChart3, PiggyBank, Settings, Calculator, type LucideIcon } from "lucide-react";

export interface NavItem { href: string; label: string; short: string; icon: LucideIcon }

export const NAV: NavItem[] = [
  { href: "/", label: "Нүүр хуудас", short: "Нүүр", icon: LayoutGrid },
  { href: "/transactions", label: "Гүйлгээ", short: "Гүйлгээ", icon: ArrowLeftRight },
  { href: "/budget", label: "Сарын төсөв", short: "Төсөв", icon: PieChart },
  { href: "/reports", label: "Санхүүгийн тайлан", short: "Тайлан", icon: BarChart3 },
  { href: "/savings", label: "Хуримтлал", short: "Хуримтлал", icon: PiggyBank },
  { href: "/simulator", label: "Хэмнэлтийн тооцоолуур", short: "Тооцоолуур", icon: Calculator },
  { href: "/settings", label: "Тохиргоо", short: "Тохиргоо", icon: Settings },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
