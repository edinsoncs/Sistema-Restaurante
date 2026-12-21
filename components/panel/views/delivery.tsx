"use client";

import { useState } from "react";
import clsx from "clsx";
import { Bike, CheckCircle2, Clock, MapPin, Phone, Printer, Send, Users } from "lucide-react";
import { fill } from "@/lib/panel/i18n";
import { updateOrder } from "@/lib/panel/store";
import type { Order } from "@/lib/panel/types";
import { Button, Card, CardHeader, EmptyState, minutesSince, promisedMinutes, startOfDay, urgency, usePanel } from "@/components/panel/shared";
import { useTickets } from "@/components/panel/print/use-tickets";

export function DeliveryView() {
  const { data, t, go, now } = usePanel();
  const drivers = data.staff.filter((member) => member.role === "driver" && member.active);
  const deliveries = data.orders.filter((order) => order.fulfillment === "delivery");
  const toDispatch = deliveries.filter((order) => order.status === "ready").sort((a, b) => a.createdAt - b.createdAt);
  const kitchen = deliveries.filter((order) => ["new", "preparing", "oven"].includes(order.status));
  const onTheWay = deliveries.filter((order) => order.status === "onTheWay").sort((a, b) => a.createdAt - b.createdAt);
  const todayStart = startOfDay(now);

  return (
    <div className="space-y-6">
      {!drivers.length ? (
        <Card className="flex flex-wrap items-center gap-4 border-violet-200 bg-violet-50/60 p-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
            <Users className="h-5 w-5" />
          </span>
          <p className="flex-1 text-sm font-medium">{t.noDrivers}</p>
          <Button variant="secondary" onClick={() => go("team")}>
            {t.goTeam}
          </Button>
        </Card>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr_340px]">
        <Card className="pb-3">
          <CardHeader title={`${t.toDispatch} · ${toDispatch.length}`} hint={kitchen.length ? `${kitchen.length} ${t.status.preparing.toLowerCase()}` : undefined} />
          <div className="mt-3 space-y-3 px-3">
            {toDispatch.length ? toDispatch.map((order) => <DeliveryCard key={order.id} order={order} />) : <EmptyState icon={<Send />} title={t.nothingToDispatch} />}
          </div>
        </Card>

        <Card className="pb-3">
          <CardHeader title={`${t.onTheWay} · ${onTheWay.length}`} />
          <div className="mt-3 space-y-3 px-3">
            {onTheWay.length ? onTheWay.map((order) => <DeliveryCard key={order.id} order={order} />) : <EmptyState icon={<Bike />} title={t.nothingOnTheWay} />}
          </div>
        </Card>

        <Card className="pb-3">
          <CardHeader title={t.drivers} />
          <ul className="mt-3 divide-y divide-stone-100">
            {drivers.map((driver) => {
              const route = onTheWay.filter((order) => order.driverId === driver.id);
              const done = deliveries.filter((order) => order.driverId === driver.id && order.status === "delivered" && order.createdAt >= todayStart);
              const times = done
                .map((order) => (order.statusTimes.delivered && order.statusTimes.onTheWay ? (order.statusTimes.delivered - order.statusTimes.onTheWay) / 60_000 : null))
                .filter((value): value is number => value !== null);
              const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : null;
              return (
                <li key={driver.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-sm font-semibold">{driver.name.slice(0, 1).toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{driver.name}</p>
                    <p className={clsx("text-xs font-medium", route.length ? "text-violet-600" : "text-emerald-600")}>
                      {route.length ? fill(t.onRoute, { n: route.length }) : t.available}
                    </p>
                  </div>
                  <div className="text-right text-xs text-stone-500">
                    <p>
                      <span className="font-semibold text-ink">{done.length}</span> {t.deliveriesToday.toLowerCase()}
                    </p>
                    {avg !== null ? (
                      <p>
                        {t.avgDelivery} <span className="font-semibold text-ink">{avg}′</span>
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
            {!drivers.length ? <li className="px-5 py-6 text-center text-xs text-stone-400">—</li> : null}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function DeliveryCard({ order }: { order: Order }) {
  const { data, update, t, money, now } = usePanel();
  const tickets = useTickets();
  const drivers = data.staff.filter((member) => member.role === "driver" && member.active);
  const [driver, setDriver] = useState(order.driverId ?? "");
  const tone = urgency(order, data, now);
  const assigned = data.staff.find((member) => member.id === order.driverId);

  return (
    <article className="rounded-xl border border-stone-200/80 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold">
            #{order.number} · {order.customerName}
          </p>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`}
            target="_blank"
            rel="noreferrer"
            className="mt-1 flex items-center gap-1.5 truncate text-[13px] text-stone-600 hover:text-ink hover:underline"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {order.address || "—"}
          </a>
          {order.customerPhone ? (
            <a href={`tel:${order.customerPhone.replace(/\s/g, "")}`} className="mt-0.5 flex items-center gap-1.5 text-xs text-stone-500 hover:text-ink">
              <Phone className="h-3 w-3" />
              {order.customerPhone}
            </a>
          ) : null}
        </div>
        <div className="shrink-0 text-right">
          <p
            className={clsx(
              "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums",
              tone === "late" ? "bg-rose-50 text-rose-600" : tone === "warn" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"
            )}
          >
            <Clock className="h-3 w-3" />
            {minutesSince(order.createdAt, now)}′
          </p>
          <p className="mt-1 text-[11px] text-stone-400">{fill(t.promised, { n: promisedMinutes(order, data) })}</p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-lg bg-stone-50 px-3 py-2 text-[13px]">
        <span className="text-stone-600">
          {order.items.reduce((sum, item) => sum + item.qty, 0)} {t.items}
        </span>
        {order.paid ? (
          <span className="font-semibold text-emerald-700">
            {t.paid} · {money(order.total)}
          </span>
        ) : (
          <span className="font-semibold text-amber-700">{fill(t.collectOnDelivery, { amount: money(order.total) })}</span>
        )}
      </div>

      {order.status === "ready" ? (
        <div className="mt-3 flex gap-2">
          <Button variant="secondary" className="w-10 shrink-0 px-0" title={t.print.deliveryTicket} onClick={() => tickets.delivery(order)} data-testid="delivery-print">
            <Printer className="h-4 w-4" />
          </Button>
          <select
            value={driver}
            onChange={(event) => setDriver(event.target.value)}
            disabled={!drivers.length}
            className="h-10 min-w-0 flex-1 rounded-xl border border-stone-200 bg-white px-3 text-sm outline-none focus:border-ink disabled:bg-stone-50"
          >
            <option value="">{t.chooseDriver}</option>
            {drivers.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
          <Button disabled={!driver} onClick={() => update((draft) => updateOrder(draft, order.id, { status: "onTheWay", driverId: driver }))}>
            <Send className="h-4 w-4" />
            {t.advance.onTheWay}
          </Button>
        </div>
      ) : (
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-[13px] text-stone-600">
            <Bike className="h-4 w-4 text-violet-500" />
            {assigned?.name ?? "—"}
          </span>
          <Button variant="ghost" className="ml-auto w-10 px-0" title={t.print.deliveryTicket} onClick={() => tickets.delivery(order)}>
            <Printer className="h-4 w-4" />
          </Button>
          <Button variant="secondary" onClick={() => update((draft) => updateOrder(draft, order.id, { status: "delivered", paid: true }))}>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {t.markDelivered}
          </Button>
        </div>
      )}
    </article>
  );
}
