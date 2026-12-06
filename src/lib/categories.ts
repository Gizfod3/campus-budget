import type { Category } from "./types";

/**
 * Built-in categories. IDs are fixed UUIDs so they are stable across devices
 * and safe to store in PostgreSQL uuid columns.
 */
export const DEFAULT_CATEGORIES: Category[] = [
  // Expenses
  { id: "00000000-0000-4000-8000-000000000101", key: "rent", type: "expense", name: "Байрны түрээс", icon: "home", color: "#6366F1", essential: true, isDefault: true },
  { id: "00000000-0000-4000-8000-000000000102", key: "transport", type: "expense", name: "Унаа, тээвэр", icon: "bus", color: "#3B82F6", essential: true, isDefault: true },
  { id: "00000000-0000-4000-8000-000000000103", key: "food", type: "expense", name: "Хоол, хүнс", icon: "utensils", color: "#F97316", essential: true, isDefault: true },
  { id: "00000000-0000-4000-8000-000000000104", key: "supplies", type: "expense", name: "Хичээлийн хэрэгсэл", icon: "book", color: "#A855F7", essential: true, isDefault: true },
  { id: "00000000-0000-4000-8000-000000000105", key: "tuition", type: "expense", name: "Сургалтын төлбөр", icon: "graduation", color: "#0EA5E9", essential: true, isDefault: true },
  { id: "00000000-0000-4000-8000-000000000106", key: "phone", type: "expense", name: "Утас, интернэт", icon: "wifi", color: "#14B8A6", essential: true, isDefault: true },
  { id: "00000000-0000-4000-8000-000000000107", key: "utilities", type: "expense", name: "Ус, цахилгаан", icon: "zap", color: "#EAB308", essential: true, isDefault: true },
  { id: "00000000-0000-4000-8000-000000000108", key: "health", type: "expense", name: "Эрүүл мэнд", icon: "heart", color: "#EF4444", essential: true, isDefault: true },
  { id: "00000000-0000-4000-8000-000000000109", key: "fun", type: "expense", name: "Үзвэр, үйлчилгээ", icon: "ticket", color: "#EC4899", essential: false, isDefault: true },
  { id: "00000000-0000-4000-8000-000000000110", key: "clothes", type: "expense", name: "Хувцас", icon: "shirt", color: "#8B5CF6", essential: false, isDefault: true },
  { id: "00000000-0000-4000-8000-000000000111", key: "other", type: "expense", name: "Бусад", icon: "dots", color: "#94A3B8", essential: false, isDefault: true },
  // Income
  { id: "00000000-0000-4000-8000-000000000201", key: "salary", type: "income", name: "Цалин", icon: "briefcase", color: "#10B981", essential: false, isDefault: true },
  { id: "00000000-0000-4000-8000-000000000202", key: "stipend", type: "income", name: "Оюутны тэтгэлэг", icon: "graduation", color: "#6366F1", essential: false, isDefault: true },
  { id: "00000000-0000-4000-8000-000000000203", key: "family", type: "income", name: "Гэр бүлийн дэмжлэг", icon: "users", color: "#F59E0B", essential: false, isDefault: true },
  { id: "00000000-0000-4000-8000-000000000204", key: "parttime", type: "income", name: "Цагийн ажлын орлого", icon: "clock", color: "#0EA5E9", essential: false, isDefault: true },
  { id: "00000000-0000-4000-8000-000000000205", key: "otherIncome", type: "income", name: "Бусад орлого", icon: "coins", color: "#64748B", essential: false, isDefault: true },
];

export const CAT = Object.fromEntries(DEFAULT_CATEGORIES.map((c) => [c.key!, c.id])) as Record<
  | "rent" | "transport" | "food" | "supplies" | "tuition" | "phone" | "utilities" | "health" | "fun" | "clothes" | "other"
  | "salary" | "stipend" | "family" | "parttime" | "otherIncome",
  string
>;

export const CATEGORY_COLORS = [
  "#6366F1", "#10B981", "#F97316", "#3B82F6", "#A855F7", "#EC4899",
  "#14B8A6", "#EAB308", "#EF4444", "#0EA5E9", "#8B5CF6", "#94A3B8",
];

export const ICON_CHOICES = [
  "home", "bus", "utensils", "book", "graduation", "wifi", "zap", "heart", "ticket", "shirt",
  "coffee", "gift", "plane", "laptop", "phone", "dumbbell", "music", "gamepad", "car", "pill",
  "shopping", "pawprint", "sparkles", "dots",
];
