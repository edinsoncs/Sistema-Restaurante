"use client";

import clsx from "clsx";
import { AlertTriangle, ArrowRight, Bike, CheckCircle2, ClipboardList, Clock, Globe, PackageX, Plus, Receipt, Sparkles, Timer, Wallet } from "lucide-react";
import { activeStatuses } from "@/lib/panel/config";
import { withDemoData, withoutDemoData } from "@/lib/panel/demo";
import { fill } from "@/lib/panel/i18n";
import type { Module, Order } from "@/lib/panel/types";
import { BarList, Button, Card, CardHeader, EmptyState, Kpi, StatusPill, minutesSince, startOfDay, statusDot, urgency, usePanel } from "@/components/panel/shared";

function revenue(orders: Order[]) {
  return orders.filter((order) => order.status !== "cancelled").reduce((sum, order) => sum + order.total, 0);
}

function pct(current: number, previous: number) {
  return previous > 0 ? ((current - previous) / previous) * 100 : null;
}

export function Overview() {
  const { data, update, t, profile, money, now, go, openNewOrder } = usePanel();

  const todayStart = startOfDay(now);
  const yesterdayStart = startOfDay(now, 1);
  const elapsedToday = now - todayStart;
  const today = data.orders.filter((order) => order.createdAt >= todayStart);
  // Same time window yesterday, for a fair comparison.
  const yesterday = data.orders.filter((order) => order.createdAt >= yesterdayStart && order.createdAt < yesterdayStart + elapsedToday);
  const valid = (orders: Order[]) => orders.filter((order) => order.status !== "cancelled");

  const prepTimes = today
    .map((order) => (order.statusTimes.ready && order.statusTimes.new ? (order.statusTimes.ready - order.statusTimes.new) / 60_000 : null))
    .filter((value): value is number => value !== null);
  const avgPrep = prepTimes.length ? Math.round(prepTimes.reduce((a, b) => a + b, 0) / prepTimes.length) : null;

  const active = data.orders.filter((order) => activeStatuses.includes(order.status));
  const late = active.filter((order) => urgency(order, data, now) === "late");
  const readyNoDriver = active.filter((order) => order.fulfillment === "delivery" && order.status === "ready");
  const soldOut = data.products.filter((product) => !product.available);

  const alerts: { icon: React.ReactNode; text: string; module: Module; tone: string }[] = [];
  if (late.length) alerts.push({ icon: <Clock />, text: fill(t.alertLate, { n: late.length }), module: "orders", tone: "text-rose-600 bg-rose-50" });
  if (profile.hasDelivery && readyNoDriver.length)
    alerts.push({ icon: <Bike />, text: fill(t.alertReady, { n: readyNoDriver.length }), module: "delivery", tone: "text-violet-600 bg-violet-50" });
  if (soldOut.length) alerts.push({ icon: <PackageX />, text: fill(t.alertSoldOut, { n: soldOut.length }), module: "menu", tone: "text-amber-700 bg-amber-50" });
  if (!data.settings.acceptingOnline) alerts.push({ icon: <Globe />, text: t.alertClosed, module: "online", tone: "text-stone-600 bg-stone-100" });

  const hour = new Date(now).getHours();
  const greeting = hour < 12 ? t.greetingMorning : hour < 20 ? t.greetingAfternoon : t.greetingEvening;
  const flow = profile.flow.filter((step) => step !== "delivered");

  const byChannel = profile.channels
    .map((channel) => ({ label: t.channel[channel], value: revenue(today.filter((order) => order.channel === channel)) }))
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value);

  if (!data.orders.length) {
    return (
      <div className="space-y-6">
        <Greeting greeting={greeting} name={data.businessName} />
        <Card className="overflow-hidden">
          <div className="grid gap-0 md:grid-cols-[1.2fr_1fr]">
            <div className="p-8 sm:p-10">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-saffron/15 text-saffron-deep">
                <Receipt className="h-6 w-6" />
              </span>
              <h2 className="mt-5 font-display text-3xl font-medium tracking-tight">{t.emptyTitle}</h2>
              <p className="mt-2 max-w-md text-[15px] leading-relaxed text-stone-600">{t.emptyDesc}</p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Button onClick={() => openNewOrder()}>
                  <Plus className="h-4 w-4" />
                  {t.firstOrder}
                </Button>
                <Button variant="secondary" onClick={() => update((draft) => withDemoData(withoutDemoData(draft)))}>
                  <Sparkles className="h-4 w-4" />
                  {t.loadDemo}
                </Button>
                <a href="/pedir" target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-stone-600 transition hover:bg-stone-100 hover:text-ink">
                  <Globe className="h-4 w-4" />
                  {t.viewStore}
                </a>
              </div>
            </div>
            <div className="relative hidden overflow-hidden bg-ink p-8 md:block">
              <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-saffron/25 blur-3xl" />
              <div className="relative space-y-3">
                {flow.map((step, index) => (
                  <div key={step} className="flex items-center gap-3 rounded-xl bg-white/[0.06] px-4 py-3 text-sm text-white/80" style={{ marginLeft: index * 12 }}>
                    <span className={clsx("h-2 w-2 rounded-full", statusDot[step])} />
                    {t.status[step]}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Greeting greeting={greeting} name={data.businessName} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label={t.salesToday} value={money(revenue(today))} delta={pct(revenue(today), revenue(yesterday))} deltaLabel={t.vsYesterday} icon={<Wallet />} />
        <Kpi label={t.ordersToday} value={String(valid(today).length)} delta={pct(valid(today).length, valid(yesterday).length)} deltaLabel={t.vsYesterday} icon={<ClipboardList />} />
        <Kpi
          label={t.avgTicket}
          value={valid(today).length ? money(revenue(today) / valid(today).length) : "—"}
          delta={valid(today).length && valid(yesterday).length ? pct(revenue(today) / valid(today).length, revenue(yesterday) / valid(yesterday).length) : null}
          deltaLabel={t.vsYesterday}
          icon={<Receipt />}
        />
        <Kpi label={t.avgPrep} value={avgPrep !== null ? `${avgPrep} ${t.minutes}` : "—"} icon={<Timer />} />
      </div>

      {/* Live pipeline */}
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">{t.inProgress}</h3>
          <button type="button" onClick={() => go("orders")} className="inline-flex items-center gap-1 text-[13px] font-semibold text-stone-500 hover:text-ink">
            {t.seeAll}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {flow.map((step) => {
            const count = active.filter((order) => order.status === step).length;
            return (
              <button
                key={step}
                type="button"
                onClick={() => go(step === "onTheWay" ? "delivery" : "orders")}
                className="group rounded-xl border border-stone-200/80 p-4 text-left transition hover:border-stone-300 hover:bg-stone-50"
              >
                <span className="flex items-center gap-2 text-[13px] font-medium text-stone-500">
                  <span className={clsx("h-2 w-2 rounded-full", statusDot[step])} />
                  {t.status[step]}
                </span>
                <span className="mt-2 block font-display text-3xl font-medium tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader
            title={t.recentOrders}
            action={
              <button type="button" onClick={() => go("orders")} className="inline-flex items-center gap-1 text-[13px] font-semibold text-stone-500 hover:text-ink">
                {t.seeAll}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            }
          />
          <ul className="mt-3 divide-y divide-stone-100">
            {data.orders.slice(0, 7).map((order) => {
              const tone = activeStatuses.includes(order.status) ? urgency(order, data, now) : "ok";
              return (
                <li key={order.id} className="flex items-center gap-4 px-5 py-3">
                  <span className="w-14 shrink-0 text-sm font-semibold tabular-nums">#{order.number}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{order.customerName || (order.table ? `${t.table} ${order.table}` : t.channel[order.channel])}</p>
                    <p className="truncate text-xs text-stone-500">
                      {t.fulfillment[order.fulfillment]} · {t.channel[order.channel]}
                    </p>
                  </div>
                  <span
                    className={clsx(
                      "hidden w-16 shrink-0 text-right text-xs tabular-nums sm:block",
                      tone === "late" ? "font-semibold text-rose-600" : tone === "warn" ? "text-amber-600" : "text-stone-400"
                    )}
                  >
                    {minutesSince(order.createdAt, now)} {t.minutes}
                  </span>
                  <StatusPill status={order.status} label={t.status[order.status]} />
                  <span className="w-20 shrink-0 text-right text-sm font-semibold tabular-nums">{money(order.total)}</span>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="space-y-6">
          <Card className="pb-4">
            <CardHeader title={t.alerts} />
            <div className="mt-3 space-y-2 px-4">
              {alerts.length ? (
                alerts.map((alert) => (
                  <button
                    key={alert.text}
                    type="button"
                    onClick={() => go(alert.module)}
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-stone-50"
                  >
                    <span className={clsx("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg [&_svg]:h-4 [&_svg]:w-4", alert.tone)}>{alert.icon}</span>
                    <span className="flex-1 text-sm font-medium">{alert.text}</span>
                    <ArrowRight className="h-4 w-4 text-stone-300" />
                  </button>
                ))
              ) : (
                <div className="flex items-center gap-3 rounded-xl bg-emerald-50 px-3 py-3 text-sm font-medium text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" />
                  {t.noAlerts}
                </div>
              )}
            </div>
          </Card>

          <Card className="pb-5">
            <CardHeader title={t.salesByChannel} hint={t.today} />
            <div className="mt-4 px-5">
              {byChannel.length ? <BarList rows={byChannel} format={money} /> : <EmptyState icon={<AlertTriangle />} title={t.noSales} />}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Greeting({ greeting, name }: { greeting: string; name: string }) {
  return (
    <div>
      <p className="font-display text-3xl font-medium tracking-tight sm:text-[2.2rem]">
        {greeting}, <span className="text-saffron-deep">{name}</span>
      </p>
    </div>
  );
}
