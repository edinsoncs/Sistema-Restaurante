"use client";

import { useState } from "react";
import { Ban, ClipboardList, Download, Receipt, Wallet } from "lucide-react";
import type { Order } from "@/lib/panel/types";
import { BarList, Button, Card, CardHeader, EmptyState, Kpi, Segmented, startOfDay, usePanel } from "@/components/panel/shared";

type Range = "today" | "7" | "30";

export function SalesView() {
  const { data, t, profile, money, now } = usePanel();
  const [range, setRange] = useState<Range>("7");

  const days = range === "today" ? 1 : Number(range);
  const from = startOfDay(now, days - 1);
  const previousFrom = startOfDay(now, days * 2 - 1);
  const inRange = data.orders.filter((order) => order.createdAt >= from);
  const previous = data.orders.filter((order) => order.createdAt >= previousFrom && order.createdAt < from);
  const valid = inRange.filter((order) => order.status !== "cancelled");
  const previousValid = previous.filter((order) => order.status !== "cancelled");
  const sum = (orders: Order[]) => orders.reduce((total, order) => total + order.total, 0);
  const pct = (a: number, b: number) => (b > 0 ? ((a - b) / b) * 100 : null);
  const deltaLabel = range === "today" ? t.vsYesterday : t.vsPrevious;

  // Time series: by hour for today, by day otherwise.
  const buckets =
    range === "today"
      ? Array.from({ length: 24 }, (_, hour) => ({
          label: `${hour}`,
          value: sum(valid.filter((order) => new Date(order.createdAt).getHours() === hour))
        }))
      : Array.from({ length: days }, (_, index) => {
          const start = startOfDay(now, days - 1 - index);
          const end = start + 86_400_000;
          return {
            label: new Date(start).toLocaleDateString(data.language, days > 7 ? { day: "numeric" } : { weekday: "short" }),
            value: sum(valid.filter((order) => order.createdAt >= start && order.createdAt < end))
          };
        });
  const visibleBuckets = range === "today" ? buckets.slice(Math.min(...buckets.map((b, i) => (b.value ? i : 24)), 8), 24) : buckets;
  const max = Math.max(...visibleBuckets.map((bucket) => bucket.value), 1);

  const byChannel = profile.channels
    .map((channel) => ({ label: t.channel[channel], value: sum(valid.filter((order) => order.channel === channel)) }))
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value);
  const byFulfillment = profile.fulfillments
    .map((item) => ({ label: t.fulfillment[item], value: sum(valid.filter((order) => order.fulfillment === item)) }))
    .filter((row) => row.value > 0);
  const byPayment = (["cash", "card", "online", "transfer"] as const)
    .map((method) => ({ label: t.payment[method], value: sum(valid.filter((order) => order.payment === method)) }))
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value);

  const products = new Map<string, { name: string; qty: number; revenue: number }>();
  valid.forEach((order) =>
    order.items.forEach((item) => {
      const entry = products.get(item.name) ?? { name: item.name, qty: 0, revenue: 0 };
      entry.qty += item.qty;
      entry.revenue += item.qty * item.price;
      products.set(item.name, entry);
    })
  );
  const top = Array.from(products.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 6);

  function exportCsv() {
    const header = ["number", "date", "status", "channel", "fulfillment", "customer", "items", "payment", "paid", "total"];
    const rows = inRange.map((order) => [
      order.number,
      new Date(order.createdAt).toISOString(),
      order.status,
      order.channel,
      order.fulfillment,
      order.customerName,
      order.items.map((item) => `${item.qty}x ${item.name}`).join(" | "),
      order.payment,
      order.paid ? "yes" : "no",
      order.total.toFixed(2)
    ]);
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `ventas-${new Date(now).toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          value={range}
          onChange={setRange}
          options={[
            { value: "today", label: t.today },
            { value: "7", label: t.last7 },
            { value: "30", label: t.last30 }
          ]}
        />
        <Button variant="secondary" onClick={exportCsv} disabled={!inRange.length}>
          <Download className="h-4 w-4" />
          {t.exportCsv}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label={t.revenue} value={money(sum(valid))} delta={pct(sum(valid), sum(previousValid))} deltaLabel={deltaLabel} icon={<Wallet />} />
        <Kpi label={t.orders} value={String(valid.length)} delta={pct(valid.length, previousValid.length)} deltaLabel={deltaLabel} icon={<ClipboardList />} />
        <Kpi
          label={t.avgTicket}
          value={valid.length ? money(sum(valid) / valid.length) : "—"}
          delta={valid.length && previousValid.length ? pct(sum(valid) / valid.length, sum(previousValid) / previousValid.length) : null}
          deltaLabel={deltaLabel}
          icon={<Receipt />}
        />
        <Kpi label={t.cancelled} value={String(inRange.length - valid.length)} icon={<Ban />} />
      </div>

      <Card className="pb-5">
        <CardHeader title={range === "today" ? t.byHour : t.byDay} hint={money(sum(valid))} />
        {valid.length ? (
          <div className="mt-8 flex h-60 items-end gap-1 px-5 sm:gap-2">
            {visibleBuckets.map((bucket, index) => {
              const isMax = bucket.value === max && bucket.value > 0;
              return (
                <div key={index} className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end">
                  {visibleBuckets.length <= 8 && bucket.value ? (
                    <span className="mb-1.5 text-[11px] font-semibold tabular-nums text-stone-500">{money(bucket.value)}</span>
                  ) : (
                    <span className="pointer-events-none absolute -top-6 z-10 hidden whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[11px] font-semibold text-white group-hover:block">
                      {money(bucket.value)}
                    </span>
                  )}
                  <div
                    className={`w-full max-w-[56px] rounded-t-lg transition-all duration-500 ${isMax ? "bg-saffron" : "bg-ink/80 group-hover:bg-ink"}`}
                    style={{ height: `${Math.max((bucket.value / max) * 82, bucket.value ? 2 : 0)}%` }}
                  />
                  <span className="mt-2 w-full truncate text-center text-[10px] font-semibold uppercase tracking-wide text-stone-400">{bucket.label}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState title={t.noSales} />
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="pb-5">
          <CardHeader title={t.salesByChannel} />
          <div className="mt-4 px-5">{byChannel.length ? <BarList rows={byChannel} format={money} /> : <EmptyState title={t.noSales} />}</div>
        </Card>
        <Card className="pb-5">
          <CardHeader title={t.byFulfillment} />
          <div className="mt-4 px-5">{byFulfillment.length ? <BarList rows={byFulfillment} format={money} /> : <EmptyState title={t.noSales} />}</div>
        </Card>
        <Card className="pb-5">
          <CardHeader title={t.paymentMethods} />
          <div className="mt-4 px-5">{byPayment.length ? <BarList rows={byPayment} format={money} /> : <EmptyState title={t.noSales} />}</div>
        </Card>
      </div>

      <Card className="pb-2">
        <CardHeader title={t.topProducts} />
        {top.length ? (
          <ul className="mt-3 divide-y divide-stone-100">
            {top.map((product, index) => (
              <li key={product.name} className="flex items-center gap-4 px-5 py-3">
                <span className="w-6 text-sm font-semibold text-stone-400 tabular-nums">{index + 1}</span>
                <span className="flex-1 truncate text-sm font-medium">{product.name}</span>
                <span className="text-[13px] tabular-nums text-stone-500">
                  {product.qty} {t.units}
                </span>
                <span className="w-24 text-right text-sm font-semibold tabular-nums">{money(product.revenue)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={t.noSales} />
        )}
      </Card>
    </div>
  );
}
