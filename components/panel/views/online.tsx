"use client";

import { useState } from "react";
import clsx from "clsx";
import { Check, ExternalLink, Globe, LayoutGrid, Pause, Play } from "lucide-react";
import type { Settings } from "@/lib/panel/types";
import { Button, Card, CardHeader, Input, Kpi, Select, startOfDay, usePanel } from "@/components/panel/shared";

const currencies = ["USD", "EUR", "CLP", "MXN", "ARS", "PEN", "COP", "BRL", "UYU", "GBP", "CNY", "RUB"];

export function OnlineView() {
  const { data, update, t, profile, money, now, go } = usePanel();
  const [saved, setSaved] = useState(false);
  const todayStart = startOfDay(now);
  const weekStart = startOfDay(now, 6);
  const web = data.orders.filter((order) => order.channel === "web" && order.status !== "cancelled");
  const webToday = web.filter((order) => order.createdAt >= todayStart);
  const week = data.orders.filter((order) => order.createdAt >= weekStart && order.status !== "cancelled");
  const onlineWeek = week.filter((order) => order.channel === "web" || order.channel === "apps");
  const share = week.length ? Math.round((onlineWeek.reduce((s, o) => s + o.total, 0) / week.reduce((s, o) => s + o.total, 0)) * 100) : null;
  const open = data.settings.acceptingOnline;

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    update((draft) => ({ ...draft, settings: { ...draft.settings, [key]: value } }));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1500);
  }

  const number = (key: keyof Settings) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(event.target.value);
    if (Number.isFinite(value) && value >= 0) set(key, value as never);
  };

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="grid md:grid-cols-[1.3fr_1fr]">
          <div className="p-7">
            <span className={clsx("inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold", open ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600")}>
              <span className={clsx("h-2 w-2 rounded-full", open ? "animate-pulse bg-emerald-500" : "bg-stone-400")} />
              {open ? t.acceptingOrders : t.pausedOrders}
            </span>
            <h2 className="mt-4 font-display text-3xl font-medium tracking-tight">{t.onlineTitle}</h2>
            <p className="mt-2 max-w-md text-[15px] leading-relaxed text-stone-600">{t.onlineDesc}</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <a href="/pedir" target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-white transition hover:bg-black">
                <ExternalLink className="h-4 w-4" />
                {t.openStore}
              </a>
              <Button variant="secondary" onClick={() => set("acceptingOnline", !open)}>
                {open ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {open ? t.pause : t.resume}
              </Button>
            </div>
          </div>
          {/* Mini preview of the storefront */}
          <div className="relative hidden items-center justify-center overflow-hidden bg-stone-100 p-6 md:flex">
            <div className="w-56 rounded-[28px] border-[6px] border-ink bg-cream p-3 shadow-2xl">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink text-saffron">
                  <Globe className="h-3.5 w-3.5" />
                </span>
                <span className="truncate text-[11px] font-semibold">{data.businessName}</span>
              </div>
              <div className="mt-3 space-y-1.5">
                {data.products.slice(0, 4).map((product) => (
                  <div key={product.id} className="flex items-center justify-between rounded-lg bg-white px-2 py-1.5 text-[10px]">
                    <span className="truncate">{product.name}</span>
                    <span className="font-semibold">{money(product.price)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-lg bg-ink py-1.5 text-center text-[10px] font-semibold text-white">{t.checkout}</div>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi label={t.webOrdersToday} value={String(webToday.length)} />
        <Kpi label={t.webSalesToday} value={money(webToday.reduce((s, o) => s + o.total, 0))} />
        <Kpi label={t.onlineShare} value={share !== null ? `${share}%` : "—"} />
      </div>

      <Card className="pb-6">
        <CardHeader
          title={t.settings}
          action={
            saved ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                <Check className="h-3.5 w-3.5" />
                {t.saved}
              </span>
            ) : null
          }
        />
        <div className="mt-4 grid gap-4 px-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={t.pickupTime}>
            <Input type="number" min={0} defaultValue={data.settings.pickupMinutes} onBlur={number("pickupMinutes")} />
          </Field>
          {profile.hasDelivery ? (
            <>
              <Field label={t.deliveryTime}>
                <Input type="number" min={0} defaultValue={data.settings.deliveryMinutes} onBlur={number("deliveryMinutes")} />
              </Field>
              <Field label={t.deliveryFee}>
                <Input type="number" min={0} step="0.1" defaultValue={data.settings.deliveryFee} onBlur={number("deliveryFee")} />
              </Field>
              <Field label={t.minOrder}>
                <Input type="number" min={0} step="0.5" defaultValue={data.settings.minOrder} onBlur={number("minOrder")} />
              </Field>
            </>
          ) : null}
          <Field label={t.currency}>
            <Select value={data.settings.currency} onChange={(event) => set("currency", event.target.value)}>
              {currencies.map((currency) => (
                <option key={currency}>{currency}</option>
              ))}
            </Select>
          </Field>
          {profile.hasTables ? (
            <Field label={t.tablesCount}>
              {/* Tables now live on the floor plan. */}
              <Button variant="secondary" className="w-full" onClick={() => go("tables")}>
                <LayoutGrid className="h-4 w-4" />
                {t.floor.goEdit} · {data.floor.items.filter((item) => item.kind === "table").length}
              </Button>
            </Field>
          ) : null}
        </div>
      </Card>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-ink/80">{label}</span>
      {children}
    </label>
  );
}
