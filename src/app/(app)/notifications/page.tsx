"use client";
import { useState } from "react";
import Link from "next/link";
import { BellOff, CheckCheck, Settings2 } from "lucide-react";
import { PageHeader } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState } from "@/components/ui/empty-state";
import { NotificationItem } from "@/components/notifications/notification-item";
import { useNotifications } from "@/hooks/use-notifications";
import { useFinance } from "@/lib/store";

export default function NotificationsPage() {
  const { list, unread } = useNotifications();
  const markRead = useFinance((s) => s.markRead);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const items = filter === "unread" ? list.filter((n) => !n.read) : list;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Мэдэгдэл"
        description="Таны санхүүгийн бодит өгөгдөлд үндэслэсэн сануулга, анхааруулга."
        actions={
          <>
            <Link href="/settings#notifications"><Button variant="outline"><Settings2 className="h-4 w-4" />Тохиргоо</Button></Link>
            <Button variant="secondary" disabled={!unread} onClick={() => markRead(list.map((n) => n.id))}><CheckCheck className="h-4 w-4" />Бүгдийг уншсан</Button>
          </>
        }
      />
      <Segmented className="mb-4" value={filter} onChange={setFilter} options={[{ value: "all", label: `Бүгд (${list.length})` }, { value: "unread", label: `Уншаагүй (${unread})` }]} />
      <Card className="p-2 md:p-3">
        {items.length === 0 ? (
          <EmptyState icon={<BellOff className="h-6 w-6" />} title={filter === "unread" ? "Уншаагүй мэдэгдэл алга" : "Мэдэгдэл алга"} description="Төсвийн хязгаар, түрээсийн төлбөр, хуримтлалын амжилт зэрэг мэдэгдэл энд харагдана." />
        ) : (
          <div className="space-y-1">{items.map((n) => <NotificationItem key={n.id} n={n} dismissible />)}</div>
        )}
      </Card>
    </div>
  );
}
