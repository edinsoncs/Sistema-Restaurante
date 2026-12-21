"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { Bike, Check, ChefHat, Clock, Minus, Plus, ShoppingBag, Store } from "lucide-react";
import { profiles } from "@/lib/panel/config";
import { fill, getDict } from "@/lib/panel/i18n";
import { PANEL_KEY, addOrder, readPanelData, writePanelData } from "@/lib/panel/store";
import type { Fulfillment, OrderItem, PanelData } from "@/lib/panel/types";
import { createMoney } from "@/components/panel/shared";

/** Public ordering page. Orders are written to the same store the dashboard reads. */
export function Storefront() {
  const [data, setData] = useState<PanelData | null>(null);
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [fulfillment, setFulfillment] = useState<Fulfillment>("pickup");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [placed, setPlaced] = useState<number | null>(null);

  useEffect(() => {
    const current = readPanelData();
    setData(current);
    setReady(true);
    if (current) {
      const options = profiles[current.businessType].fulfillments.filter((item) => item !== "dineIn");
      setFulfillment(options[0] ?? "pickup");
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === PANEL_KEY) setData(readPanelData());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const t = getDict(data?.language ?? "es");
  const money = useMemo(() => createMoney(data?.settings.currency ?? "USD", data?.language ?? "es"), [data?.settings.currency, data?.language]);

  if (!ready) return <main className="min-h-screen bg-cream" />;
  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-cream p-6 text-center">
        <p className="font-display text-2xl">{t.notInstalled}</p>
      </main>
    );
  }

  const profile = profiles[data.businessType];
  const options = profile.fulfillments.filter((item) => item !== "dineIn");
  const categories = Array.from(new Set(data.products.map((product) => product.category)));
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const deliveryFee = fulfillment === "delivery" ? data.settings.deliveryFee : 0;
  const belowMinimum = fulfillment === "delivery" && subtotal < data.settings.minOrder;
  const open = data.settings.acceptingOnline;
  const valid = open && cart.length > 0 && name.trim() && phone.trim() && (fulfillment !== "delivery" || address.trim()) && !belowMinimum;
  const count = cart.reduce((sum, item) => sum + item.qty, 0);

  function change(productId: string, delta: number) {
    setCart((current) => {
      const product = data!.products.find((item) => item.id === productId);
      const existing = current.find((item) => item.productId === productId);
      if (!existing) return product && delta > 0 ? [...current, { productId, name: product.name, price: product.price, qty: 1 }] : current;
      return current.map((item) => (item.productId === productId ? { ...item, qty: item.qty + delta } : item)).filter((item) => item.qty > 0);
    });
  }

  function placeOrder(event: React.FormEvent) {
    event.preventDefault();
    if (!valid) return;
    // Re-read right before writing so we never overwrite changes made in the dashboard.
    const latest = readPanelData() ?? data!;
    const number = latest.nextOrderNumber;
    const next = addOrder(latest, {
      channel: "web",
      fulfillment,
      customerName: name.trim(),
      customerPhone: phone.trim(),
      address: fulfillment === "delivery" ? address.trim() : "",
      table: "",
      note: "",
      items: cart,
      deliveryFee,
      payment: "cash",
      paid: false
    });
    writePanelData(next);
    setData(next);
    setPlaced(number);
    setCart([]);
  }

  if (placed !== null) {
    return (
      <main lang={data.language} className="flex min-h-screen items-center justify-center bg-cream px-5 text-ink">
        <div className="w-full max-w-md text-center motion-safe:animate-fade-up">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white motion-safe:animate-pop">
            <Check className="h-8 w-8" strokeWidth={3} />
          </span>
          <h1 className="mt-6 font-display text-4xl font-medium tracking-tight">{t.orderReceived}</h1>
          <p className="mt-3 text-stone-600">{fill(t.orderReceivedDesc, { n: placed })}</p>
          <p className="mt-1 text-sm font-semibold">
            {fill(fulfillment === "delivery" ? t.deliveryIn : t.readyIn, {
              n: fulfillment === "delivery" ? data.settings.deliveryMinutes : data.settings.pickupMinutes
            })}
          </p>
          <button type="button" onClick={() => setPlaced(null)} className="mt-8 h-11 rounded-xl bg-ink px-6 text-sm font-semibold text-white">
            {t.newOrderAgain}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main lang={data.language} className="min-h-screen bg-cream pb-28 text-ink lg:pb-0">
      {/* Hero */}
      <header className="relative overflow-hidden bg-ink text-white">
        <div aria-hidden className="absolute -left-20 -top-24 h-72 w-72 rounded-full bg-saffron/25 blur-3xl" />
        <div aria-hidden className="bg-dots absolute inset-0 opacity-[0.06]" />
        <div className="relative mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-saffron text-ink">
            <ChefHat className="h-6 w-6" />
          </span>
          <h1 className="mt-5 font-display text-4xl font-medium tracking-tight sm:text-5xl">{data.businessName}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px]">
            <span className={clsx("inline-flex items-center gap-2 rounded-full px-3 py-1 font-semibold", open ? "bg-emerald-500/15 text-emerald-300" : "bg-white/10 text-white/60")}>
              <span className={clsx("h-2 w-2 rounded-full", open ? "bg-emerald-400" : "bg-white/40")} />
              {open ? t.storeOpen : t.storeClosed}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-white/80">
              <Clock className="h-3.5 w-3.5" />
              {fill(t.readyIn, { n: data.settings.pickupMinutes })}
            </span>
            {options.includes("delivery") ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-white/80">
                <Bike className="h-3.5 w-3.5" />
                {fill(t.deliveryIn, { n: data.settings.deliveryMinutes })}
              </span>
            ) : null}
          </div>
          {!open ? <p className="mt-4 text-sm text-white/60">{t.storeClosedDesc}</p> : null}
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[1fr_360px]">
        {/* Menu */}
        <div className="space-y-10">
          {categories.map((category) => (
            <section key={category}>
              <h2 className="font-display text-2xl font-medium tracking-tight">{category}</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {data.products
                  .filter((product) => product.category === category)
                  .map((product) => {
                    const qty = cart.find((item) => item.productId === product.id)?.qty ?? 0;
                    return (
                      <div
                        key={product.id}
                        className={clsx(
                          "flex items-center justify-between gap-3 rounded-2xl border bg-white p-4 transition",
                          qty ? "border-ink ring-1 ring-ink" : "border-stone-200/80",
                          !product.available && "opacity-50"
                        )}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{product.name}</p>
                          <p className="mt-0.5 text-sm text-stone-500">{product.available ? money(product.price) : t.soldOut}</p>
                        </div>
                        {product.available && open ? (
                          qty ? (
                            <div className="flex items-center gap-1 rounded-full bg-stone-100 p-1">
                              <button type="button" aria-label="-" onClick={() => change(product.id, -1)} className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm">
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-6 text-center text-sm font-bold tabular-nums">{qty}</span>
                              <button type="button" aria-label="+" onClick={() => change(product.id, 1)} className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white">
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button type="button" aria-label="+" onClick={() => change(product.id, 1)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-white transition hover:scale-105">
                              <Plus className="h-4 w-4" />
                            </button>
                          )
                        ) : null}
                      </div>
                    );
                  })}
              </div>
            </section>
          ))}
        </div>

        {/* Checkout */}
        <form id="checkout" onSubmit={placeOrder} className="h-fit rounded-3xl border border-stone-200/80 bg-white p-6 shadow-card lg:sticky lg:top-6">
          <h2 className="font-display text-2xl font-medium">{t.yourOrder}</h2>
          {cart.length ? (
            <ul className="mt-4 space-y-2 text-sm">
              {cart.map((item) => (
                <li key={item.productId} className="flex justify-between gap-3">
                  <span className="truncate">
                    <span className="font-semibold">{item.qty}×</span> {item.name}
                  </span>
                  <span className="tabular-nums">{money(item.qty * item.price)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 flex items-center gap-2 text-sm text-stone-400">
              <ShoppingBag className="h-4 w-4" />
              {t.emptyCart}
            </p>
          )}

          {options.length > 1 ? (
            <>
              <p className="mt-6 text-xs font-semibold text-stone-500">{t.howToReceive}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {options.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setFulfillment(item)}
                    className={clsx(
                      "flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold transition",
                      fulfillment === item ? "border-ink bg-ink text-white" : "border-stone-200 text-stone-600 hover:border-stone-300"
                    )}
                  >
                    {item === "delivery" ? <Bike className="h-4 w-4" /> : <Store className="h-4 w-4" />}
                    {t.fulfillment[item]}
                  </button>
                ))}
              </div>
            </>
          ) : null}

          <div className="mt-4 space-y-2.5">
            <input required value={name} onChange={(event) => setName(event.target.value)} placeholder={t.customerName} className="h-11 w-full rounded-xl border border-stone-200 px-3 text-sm outline-none focus:border-ink focus:ring-4 focus:ring-saffron/20" />
            <input required value={phone} onChange={(event) => setPhone(event.target.value)} placeholder={t.phone} inputMode="tel" className="h-11 w-full rounded-xl border border-stone-200 px-3 text-sm outline-none focus:border-ink focus:ring-4 focus:ring-saffron/20" />
            {fulfillment === "delivery" ? (
              <input required value={address} onChange={(event) => setAddress(event.target.value)} placeholder={t.address} className="h-11 w-full rounded-xl border border-stone-200 px-3 text-sm outline-none focus:border-ink focus:ring-4 focus:ring-saffron/20" />
            ) : null}
          </div>

          <dl className="mt-5 space-y-1.5 border-t border-stone-100 pt-4 text-sm">
            <div className="flex justify-between text-stone-600">
              <dt>{t.subtotal}</dt>
              <dd className="tabular-nums">{money(subtotal)}</dd>
            </div>
            {fulfillment === "delivery" ? (
              <div className="flex justify-between text-stone-600">
                <dt>{t.shipping}</dt>
                <dd className="tabular-nums">{money(deliveryFee)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between text-base font-semibold">
              <dt>{t.total}</dt>
              <dd className="tabular-nums">{money(subtotal + deliveryFee)}</dd>
            </div>
          </dl>
          {belowMinimum && cart.length ? <p className="mt-3 text-xs font-medium text-amber-700">{fill(t.minOrderNotice, { amount: money(data.settings.minOrder) })}</p> : null}
          <p className="mt-3 text-xs text-stone-500">{t.payOnReceive}</p>
          <button type="submit" disabled={!valid} className="mt-4 h-12 w-full rounded-xl bg-ink text-sm font-semibold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:bg-stone-300">
            {t.checkout}
          </button>
          <p className="mt-4 text-center text-[11px] text-stone-400">{t.poweredBy}</p>
        </form>
      </div>

      {/* Mobile cart bar */}
      {count ? (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white/95 p-4 backdrop-blur lg:hidden">
          <a href="#checkout" className="flex h-12 items-center justify-between rounded-xl bg-ink px-5 text-sm font-semibold text-white">
            <span className="flex items-center gap-2">
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-saffron px-1.5 text-xs text-ink">{count}</span>
              {t.yourOrder}
            </span>
            <span className="tabular-nums">{money(subtotal + deliveryFee)}</span>
          </a>
        </div>
      ) : null}
    </main>
  );
}
