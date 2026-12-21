"use client";

import { useState } from "react";
import clsx from "clsx";
import { Check, ChefHat, Flame, IceCreamCone, Pizza, Plus, Printer, Trash2, Wine } from "lucide-react";
import { fill } from "@/lib/panel/i18n";
import { uid } from "@/lib/panel/store";
import type { Order, PaperWidth, Settings, Station } from "@/lib/panel/types";
import { preBillDoc, stationDocs } from "@/components/panel/print/templates";
import { Button, Card, CardHeader, Field, Input, Segmented, Toggle, usePanel } from "@/components/panel/shared";

export const stationIcon = (id: string) =>
  id === "bar" ? <Wine /> : id === "oven" ? <Pizza /> : id === "cold" ? <IceCreamCone /> : id === "hot" ? <Flame /> : <ChefHat />;

export function SettingsView() {
  const { data, update, t, money, openPrint, profile } = usePanel();
  const [saved, setSaved] = useState(false);
  const [name, setName] = useState("");

  function flash() {
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1500);
  }

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    update((draft) => ({ ...draft, settings: { ...draft.settings, [key]: value } }));
    flash();
  }

  function patchStation(id: string, patch: Partial<Station>) {
    update((draft) => ({ ...draft, stations: draft.stations.map((station) => (station.id === id ? { ...station, ...patch } : station)) }));
    flash();
  }

  function removeStation(id: string) {
    update((draft) => {
      const stations = draft.stations.filter((station) => station.id !== id);
      const fallback = stations[0]?.id ?? "hot";
      return { ...draft, stations, products: draft.products.map((product) => (product.station === id ? { ...product, station: fallback } : product)) };
    });
  }

  function addStation(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    update((draft) => ({ ...draft, stations: [...draft.stations, { id: uid(), name: name.trim(), printer: draft.settings.ticketWidth }] }));
    setName("");
  }

  const number = (key: keyof Settings) => (event: React.FocusEvent<HTMLInputElement>) => {
    const value = Number(event.target.value);
    if (Number.isFinite(value) && value >= 0) set(key, value as never);
  };

  /** Builds a sample order touching every station to try the printers. */
  function testPrint() {
    const now = Date.now();
    const items = data.stations
      .map((station) => data.products.find((product) => product.station === station.id))
      .filter((product): product is NonNullable<typeof product> => Boolean(product))
      .map((product, index) => ({
        productId: product.id,
        name: product.name,
        price: product.price,
        qty: 1 + (index % 2),
        seat: index + 1,
        course: product.course,
        station: product.station,
        modifiers: index === 0 ? [data.language === "es" ? "Sin cebolla" : "No onion"] : undefined,
        sentAt: now
      }));
    const sample: Order = {
      id: "sample",
      number: data.nextOrderNumber,
      createdAt: now,
      updatedAt: now,
      channel: "waiter",
      fulfillment: profile.hasTables ? "dineIn" : "pickup",
      status: "new",
      customerName: "",
      customerPhone: "",
      address: "",
      table: "4",
      note: "",
      items,
      deliveryFee: 0,
      total: items.reduce((sum, item) => sum + item.price * item.qty, 0),
      payment: "cash",
      paid: false,
      driverId: null,
      statusTimes: { new: now }
    };
    const ctx = { data, t, money };
    const docs = stationDocs(sample, ctx);
    docs.push(preBillDoc({ id: "sample", tableIds: [], guests: items.length, openedAt: now, pending: sample.items }, ctx, { mode: "seat" }));
    openPrint({ docs, title: t.config.test });
  }

  const savedBadge = saved ? (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
      <Check className="h-3.5 w-3.5" />
      {t.saved}
    </span>
  ) : null;

  return (
    <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
      <Card className="pb-5">
        <CardHeader title={t.config.printingTitle} hint={t.config.printingDesc} action={savedBadge} />
        <div className="mt-4 px-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400">{t.config.stations}</p>
          <ul className="mt-2 divide-y divide-stone-100 rounded-2xl border border-stone-200/80">
            {data.stations.map((station) => {
              const count = data.products.filter((product) => product.station === station.id).length;
              return (
                <li key={station.id} className="flex flex-wrap items-center gap-3 px-4 py-3" data-testid="station-row">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-600 [&_svg]:h-5 [&_svg]:w-5">{stationIcon(station.id)}</span>
                  <div className="min-w-0 flex-1">
                    <input
                      defaultValue={station.name}
                      aria-label={t.config.stationName}
                      onBlur={(event) => event.target.value.trim() && event.target.value !== station.name && patchStation(station.id, { name: event.target.value.trim() })}
                      className="h-9 w-full rounded-lg border border-transparent bg-transparent px-2 text-sm font-semibold outline-none transition hover:border-stone-200 focus:border-ink focus:bg-white"
                    />
                    <p className="px-2 text-xs text-stone-500">{fill(t.productsCount, { n: count })}</p>
                  </div>
                  <Segmented
                    size="sm"
                    value={station.printer}
                    onChange={(value) => patchStation(station.id, { printer: value })}
                    options={[
                      { value: "80mm" as const, label: "80mm" },
                      { value: "58mm" as const, label: "58mm" },
                      { value: "none" as const, label: t.config.noPrinter }
                    ]}
                  />
                  <button
                    type="button"
                    title={count ? t.config.stationInUse : t.remove}
                    disabled={data.stations.length <= 1}
                    onClick={() => removeStation(station.id)}
                    className="rounded-lg p-2 text-stone-300 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
          <form onSubmit={addStation} className="mt-3 flex gap-2">
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder={t.config.stationName} />
            <Button type="submit" variant="secondary" disabled={!name.trim()} className="shrink-0">
              <Plus className="h-4 w-4" />
              {t.config.addStation}
            </Button>
          </form>

          <div className="mt-6 space-y-1 rounded-2xl bg-stone-50 p-1">
            <ToggleRow title={t.config.expo} desc={t.config.expoDesc} checked={data.settings.expoTicket} onChange={(value) => set("expoTicket", value)} />
            <ToggleRow title={t.config.printOnSend} desc={t.config.printOnSendDesc} checked={data.settings.printOnSend} onChange={(value) => set("printOnSend", value)} />
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label={t.config.ticketWidth}>
              <Segmented
                value={data.settings.ticketWidth}
                onChange={(value: PaperWidth) => set("ticketWidth", value)}
                options={[
                  { value: "80mm" as const, label: "80 mm" },
                  { value: "58mm" as const, label: "58 mm" }
                ]}
              />
            </Field>
            <div className="flex items-end">
              <Button variant="secondary" onClick={testPrint} className="w-full">
                <Printer className="h-4 w-4" />
                {t.config.test}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <div className="space-y-6">
        <Card className="pb-5">
          <CardHeader title={t.config.serviceTitle} action={savedBadge} />
          <div className="mt-4 grid gap-4 px-5 sm:grid-cols-2">
            <Field label={t.config.taxRate}>
              <Input type="number" min={0} max={50} step="0.5" defaultValue={data.settings.taxRate} onBlur={number("taxRate")} />
            </Field>
            <Field label={t.config.serviceCharge}>
              <Input type="number" min={0} max={30} step="1" defaultValue={data.settings.serviceCharge} onBlur={number("serviceCharge")} />
            </Field>
            <Field label={t.config.longSeated}>
              <Input type="number" min={10} max={600} step="5" defaultValue={data.settings.longSeatedMinutes} onBlur={number("longSeatedMinutes")} />
            </Field>
            <div className="sm:col-span-2">
              <Field label={t.config.footer}>
                <Input
                  defaultValue={data.settings.receiptFooter}
                  placeholder={t.config.footerPlaceholder}
                  onBlur={(event) => event.target.value !== data.settings.receiptFooter && set("receiptFooter", event.target.value)}
                />
              </Field>
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex gap-4 p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-saffron/15 text-saffron-deep">
              <Printer className="h-5 w-5" />
            </span>
            <div className="text-[13px] leading-relaxed text-stone-600">
              <p className="font-semibold text-ink">{t.print.preview}</p>
              <p className="mt-1">{t.print.printHint}</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function ToggleRow({ title, desc, checked, onChange }: { title: string; desc: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className={clsx("flex items-center gap-4 rounded-xl px-4 py-3 transition", checked && "bg-white shadow-sm")}>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-stone-500">{desc}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} label={title} />
    </div>
  );
}
