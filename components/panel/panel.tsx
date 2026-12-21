"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import {
  BarChart3,
  Bike,
  ChefHat,
  ClipboardList,
  ExternalLink,
  Globe,
  LayoutGrid,
  Plus,
  Sparkles,
  Trash2,
  Users,
  UtensilsCrossed,
  BookOpen,
  Settings2,
  CheckCircle2
} from "lucide-react";
import { activeStatuses, modulesFor, profiles } from "@/lib/panel/config";
import { withDemoData, withoutDemoData } from "@/lib/panel/demo";
import { getDict } from "@/lib/panel/i18n";
import { usePanelData } from "@/lib/panel/store";
import type { Module, StaffRole } from "@/lib/panel/types";
import { NewOrderDrawer } from "@/components/panel/new-order";
import { Button, PanelContext, Toggle, createMoney, useNow, type NewOrderPrefill, type PanelContextValue } from "@/components/panel/shared";
import { Overview } from "@/components/panel/views/overview";
import { OrdersView } from "@/components/panel/views/orders";
import { DeliveryView } from "@/components/panel/views/delivery";
import { TablesView } from "@/components/panel/views/tables";
import { SalesView } from "@/components/panel/views/sales";
import { OnlineView } from "@/components/panel/views/online";
import { MenuView } from "@/components/panel/views/menu";
import { TeamView } from "@/components/panel/views/team";
import { SettingsView } from "@/components/panel/views/settings";
import { PrintPreview, type PrintRequest } from "@/components/panel/print/preview";

const moduleIcons: Record<Module, React.ReactNode> = {
  overview: <LayoutGrid />,
  orders: <ClipboardList />,
  delivery: <Bike />,
  tables: <UtensilsCrossed />,
  sales: <BarChart3 />,
  online: <Globe />,
  menu: <BookOpen />,
  team: <Users />,
  settings: <Settings2 />
};

export function Panel() {
  const { data, status, update } = usePanelData();
  const now = useNow();
  const [active, setActive] = useState<Module>("overview");
  const [role, setRole] = useState<StaffRole>("owner");
  const [drawer, setDrawer] = useState<NewOrderPrefill | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [printRequest, setPrintRequest] = useState<PrintRequest | null>(null);
  const noticeTimer = useRef<number | undefined>(undefined);
  const knownOrders = useRef<Set<string> | null>(null);

  const t = getDict(data?.language ?? "es");
  const profile = profiles[data?.businessType ?? "restaurant"];
  const money = useMemo(() => createMoney(data?.settings.currency ?? "USD", data?.language ?? "es"), [data?.settings.currency, data?.language]);

  // Toast when a web order arrives from the public store (other tab).
  useEffect(() => {
    if (!data) return;
    const ids = new Set(data.orders.map((order) => order.id));
    if (knownOrders.current) {
      const fresh = data.orders.find(
        (order) => !knownOrders.current!.has(order.id) && order.channel === "web" && !order.demo && Date.now() - order.createdAt < 60_000
      );
      if (fresh) {
        setToast(`${t.newWebOrder} #${fresh.number} · ${fresh.customerName}`);
        window.setTimeout(() => setToast(null), 5000);
      }
    }
    knownOrders.current = ids;
  }, [data, t.newWebOrder]);

  if (status === "loading" || !data) {
    if (status === "notInstalled") {
      return (
        <main className="flex min-h-screen items-center justify-center bg-cream p-6 text-center">
          <div>
            <p className="font-display text-3xl">{t.notInstalled}</p>
            <Link href="/" className="mt-5 inline-flex h-10 items-center rounded-xl bg-ink px-4 text-sm font-semibold text-white">
              {t.goInstall}
            </Link>
          </div>
        </main>
      );
    }
    return <main className="flex min-h-screen items-center justify-center bg-cream text-sm text-stone-500">{t.loading}</main>;
  }

  const modules = modulesFor(profile);
  const allowed = role === "owner" ? modules : modules.filter((module) => data.permissions[role]?.includes(module));
  const current = allowed.includes(active) ? active : allowed[0];
  const hasDemo = data.orders.some((order) => order.demo);

  const badges: Partial<Record<Module, number>> = {
    orders: data.orders.filter((order) => activeStatuses.includes(order.status) && order.status !== "onTheWay").length,
    delivery: data.orders.filter((order) => order.fulfillment === "delivery" && order.status === "ready").length
  };

  const context: PanelContextValue = {
    data,
    update,
    t,
    profile,
    money,
    now,
    role,
    go: setActive,
    openNewOrder: (prefill) => setDrawer(prefill ?? {}),
    openPrint: setPrintRequest,
    notify: (message) => {
      setNotice(message);
      window.clearTimeout(noticeTimer.current);
      noticeTimer.current = window.setTimeout(() => setNotice(null), 3200);
    }
  };

  const views: Record<Module, React.ReactNode> = {
    overview: <Overview />,
    orders: <OrdersView />,
    delivery: <DeliveryView />,
    tables: <TablesView />,
    sales: <SalesView />,
    online: <OnlineView />,
    menu: <MenuView />,
    team: <TeamView />,
    settings: <SettingsView />
  };

  return (
    <PanelContext.Provider value={context}>
      <div lang={data.language} className="min-h-screen bg-cream text-ink lg:grid lg:grid-cols-[264px_1fr]">
        {/* Sidebar */}
        <aside className="hidden border-r border-stone-200/70 bg-white/60 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
          <div className="flex items-center gap-3 px-5 py-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-saffron">
              <ChefHat className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{data.businessName}</p>
              <p className="truncate text-xs text-stone-500">{t.business[data.businessType]}</p>
            </div>
          </div>

          <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
            {allowed.map((module) => (
              <button
                key={module}
                type="button"
                onClick={() => setActive(module)}
                className={clsx(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition [&_svg]:h-[18px] [&_svg]:w-[18px]",
                  current === module ? "bg-ink text-white" : "text-stone-600 hover:bg-stone-100 hover:text-ink"
                )}
              >
                <span className={current === module ? "text-saffron" : "text-stone-400"}>{moduleIcons[module]}</span>
                <span className="flex-1 truncate">{t.modules[module]}</span>
                {badges[module] ? (
                  <span
                    className={clsx(
                      "min-w-[22px] rounded-full px-1.5 py-0.5 text-center text-[11px] font-bold tabular-nums",
                      current === module ? "bg-saffron text-ink" : "bg-stone-200/80 text-stone-700"
                    )}
                  >
                    {badges[module]}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>

          <div className="space-y-3 border-t border-stone-200/70 p-4">
            <a
              href="/pedir"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium text-stone-600 transition hover:bg-stone-100 hover:text-ink"
            >
              {t.viewStore}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <label className="block">
              <span className="px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400">{t.viewAs}</span>
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as StaffRole)}
                className="mt-1.5 h-9 w-full rounded-xl border border-stone-200 bg-white px-2.5 text-[13px] font-medium outline-none focus:border-ink"
              >
                {profile.roles.map((item) => (
                  <option key={item} value={item}>
                    {t.roles[item]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </aside>

        {/* Main */}
        <div className="flex min-w-0 flex-col">
          <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-cream/85 backdrop-blur-md">
            <div className="flex items-center gap-4 px-5 py-4 sm:px-8">
              <div className="min-w-0 flex-1">
                <h1 className="truncate font-display text-2xl font-medium tracking-tight">{t.modules[current]}</h1>
                <p className="truncate text-[13px] text-stone-500">{t.moduleHints[current]}</p>
              </div>
              <div className="hidden items-center gap-2.5 rounded-xl border border-stone-200 bg-white px-3 py-2 sm:flex">
                <span className={clsx("h-2 w-2 rounded-full", data.settings.acceptingOnline ? "bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.15)]" : "bg-stone-300")} />
                <span className="text-[13px] font-semibold">{data.settings.acceptingOnline ? t.storeOpen : t.storeClosed}</span>
                <Toggle
                  checked={data.settings.acceptingOnline}
                  label={t.storeOpen}
                  onChange={(value) => update((draft) => ({ ...draft, settings: { ...draft.settings, acceptingOnline: value } }))}
                />
              </div>
              <Button onClick={() => setDrawer({})}>
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">{t.newOrder}</span>
              </Button>
            </div>

            {/* Mobile nav */}
            <nav className="flex gap-1 overflow-x-auto px-4 pb-3 lg:hidden">
              {allowed.map((module) => (
                <button
                  key={module}
                  type="button"
                  onClick={() => setActive(module)}
                  className={clsx(
                    "inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-semibold transition [&_svg]:h-4 [&_svg]:w-4",
                    current === module ? "bg-ink text-white" : "bg-white text-stone-600"
                  )}
                >
                  {moduleIcons[module]}
                  {t.modules[module]}
                  {badges[module] ? <span className="rounded-full bg-saffron px-1.5 text-[11px] text-ink">{badges[module]}</span> : null}
                </button>
              ))}
            </nav>

            {hasDemo ? (
              <div className="flex items-center gap-3 border-t border-saffron/30 bg-saffron/10 px-5 py-2 text-[13px] sm:px-8">
                <Sparkles className="h-4 w-4 shrink-0 text-saffron-deep" />
                <span className="flex-1 text-ink/80">{t.demoBanner}</span>
                <Button size="sm" variant="ghost" onClick={() => update(withoutDemoData)}>
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.demoClear}
                </Button>
              </div>
            ) : null}
          </header>

          <main className="flex-1 px-5 py-6 sm:px-8 sm:py-8">
            <div key={current} className="mx-auto max-w-[1400px] motion-safe:animate-fade-up">
              {current ? views[current] : <p className="text-sm text-stone-500">{t.noAccess}</p>}
            </div>
          </main>
        </div>

        <NewOrderDrawer prefill={drawer} onClose={() => setDrawer(null)} />
        <PrintPreview request={printRequest} onClose={() => setPrintRequest(null)} t={t} />

        {notice ? (
          <div
            role="status"
            className="fixed bottom-6 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2.5 rounded-2xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-2xl motion-safe:animate-fade-up"
          >
            <CheckCircle2 className="h-4 w-4 text-saffron" />
            {notice}
          </div>
        ) : null}

        {toast ? (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-2xl motion-safe:animate-fade-up">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-saffron text-ink">
              <Globe className="h-4 w-4" />
            </span>
            {toast}
          </div>
        ) : null}
      </div>
    </PanelContext.Provider>
  );
}
