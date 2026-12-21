"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { fill } from "@/lib/panel/i18n";
import { seatTable, sessionForTable, sessionLabel } from "@/lib/panel/service";
import { addOrder } from "@/lib/panel/store";
import type { Channel, Fulfillment, OrderItem, PaymentMethod } from "@/lib/panel/types";
import { fulfillmentIcon } from "@/components/panel/views/orders";
import { Button, Drawer, Input, Segmented, Select, usePanel, type NewOrderPrefill } from "@/components/panel/shared";

export function NewOrderDrawer({ prefill, onClose }: { prefill: NewOrderPrefill | null; onClose: () => void }) {
  const { data, update, t, profile, money, go } = usePanel();
  const open = prefill !== null;

  const [fulfillment, setFulfillment] = useState<Fulfillment>(profile.fulfillments[0]);
  const [channel, setChannel] = useState<Channel>(profile.channels[0]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [address, setAddress] = useState("");
  const [table, setTable] = useState("");
  const [note, setNote] = useState("");
  const [items, setItems] = useState<OrderItem[]>([]);
  const [payment, setPayment] = useState<PaymentMethod>("cash");
  const [paid, setPaid] = useState(false);
  const categories = useMemo(() => Array.from(new Set(data.products.map((product) => product.category))), [data.products]);
  const [category, setCategory] = useState(categories[0] ?? "");

  // Reset the form every time the drawer opens.
  useEffect(() => {
    if (!prefill) return;
    const nextFulfillment = prefill.fulfillment ?? profile.fulfillments[0];
    setFulfillment(nextFulfillment);
    setChannel(nextFulfillment === "dineIn" && profile.channels.includes("waiter") ? "waiter" : profile.channels.find((item) => item !== "waiter") ?? profile.channels[0]);
    setTable(prefill.table ?? "");
    setCustomerName("");
    setCustomerPhone("");
    setAddress("");
    setNote("");
    setItems([]);
    setPayment("cash");
    setPaid(false);
    setCategory(categories[0] ?? "");
  }, [prefill, profile, categories]);

  const channels = profile.channels.filter((item) => (fulfillment === "dineIn" ? item === "waiter" || item === "counter" : item !== "waiter"));
  const deliveryFee = fulfillment === "delivery" ? data.settings.deliveryFee : 0;
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const floorTables = data.floor.items.filter((item) => item.kind === "table");
  const needsTable = fulfillment === "dineIn" && profile.hasTables && floorTables.length > 0;
  const valid = items.length > 0 && (fulfillment !== "delivery" || address.trim()) && (!needsTable || table);

  function changeQty(productId: string, delta: number) {
    setItems((current) => {
      const existing = current.find((item) => item.productId === productId);
      if (!existing) {
        const product = data.products.find((item) => item.id === productId);
        return product && delta > 0 ? [...current, { productId, name: product.name, price: product.price, qty: 1 }] : current;
      }
      return current.map((item) => (item.productId === productId ? { ...item, qty: item.qty + delta } : item)).filter((item) => item.qty > 0);
    });
  }

  function submit() {
    if (!valid) return;
    update((draft) => {
      // Dine-in orders attach to the table's session (seating the table if it was free).
      let base = draft;
      let sessionId: string | undefined;
      let label = "";
      if (needsTable) {
        const tableItem = draft.floor.items.find((item) => item.id === table);
        const existing = sessionForTable(draft, table);
        if (existing) sessionId = existing.id;
        else [base, sessionId] = seatTable(draft, table, Math.max(1, Math.min(2, tableItem?.seats ?? 2)), undefined);
        const session = base.sessions.find((entry) => entry.id === sessionId);
        label = session ? sessionLabel(base, session) : tableItem?.label ?? "";
      }
      return addOrder(base, {
        channel: channels.includes(channel) ? channel : channels[0] ?? profile.channels[0],
        fulfillment,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        address: fulfillment === "delivery" ? address.trim() : "",
        table: label,
        note: note.trim(),
        items,
        deliveryFee,
        payment,
        paid,
        sessionId,
        waiterId: base.sessions.find((entry) => entry.id === sessionId)?.waiterId
      });
    });
    onClose();
    go("orders");
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={t.newOrder}
      footer={
        <div className="flex items-center justify-between gap-4">
          <div className="text-sm">
            <span className="text-stone-500">{t.total}</span>{" "}
            <span className="font-display text-2xl font-medium tabular-nums">{money(subtotal + deliveryFee)}</span>
          </div>
          <Button onClick={submit} disabled={!valid}>
            {fill(t.createOrder, { n: data.nextOrderNumber })}
          </Button>
        </div>
      }
    >
      <div className="grid gap-0 md:grid-cols-[1fr_300px]">
        <div className="space-y-6 p-6">
          {/* How */}
          <div className="flex flex-wrap items-center gap-3">
            {profile.fulfillments.length > 1 ? (
              <Segmented
                value={fulfillment}
                onChange={setFulfillment}
                options={profile.fulfillments.map((item) => ({ value: item, label: <>{fulfillmentIcon[item]}{t.fulfillment[item]}</> }))}
              />
            ) : null}
            {channels.length > 1 ? (
              <Select value={channels.includes(channel) ? channel : channels[0]} onChange={(event) => setChannel(event.target.value as Channel)} className="w-auto">
                {channels.map((item) => (
                  <option key={item} value={item}>
                    {t.channel[item]}
                  </option>
                ))}
              </Select>
            ) : null}
          </div>

          {/* Customer */}
          <div className="grid gap-3 sm:grid-cols-2">
            <Input value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder={t.customerName} />
            <Input value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} placeholder={t.phone} inputMode="tel" />
            {fulfillment === "delivery" ? (
              <Input className="sm:col-span-2" value={address} onChange={(event) => setAddress(event.target.value)} placeholder={`${t.address} *`} />
            ) : null}
            {needsTable ? (
              <Select value={table} onChange={(event) => setTable(event.target.value)} className="sm:col-span-2" data-testid="order-table">
                <option value="">{t.selectTable} *</option>
                {data.floor.areas.map((area) => (
                  <optgroup key={area.id} label={area.name}>
                    {floorTables
                      .filter((item) => item.areaId === area.id)
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {t.table} {item.label} · {item.seats}p{sessionForTable(data, item.id) ? ` · ${t.occupied}` : ""}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </Select>
            ) : null}
          </div>

          {/* Products */}
          <div>
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={clsx(
                    "shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold transition",
                    category === item ? "bg-ink text-white" : "bg-white text-stone-600 ring-1 ring-stone-200 hover:text-ink"
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {data.products
                .filter((product) => product.category === category)
                .map((product) => {
                  const qty = items.find((item) => item.productId === product.id)?.qty ?? 0;
                  return (
                    <button
                      key={product.id}
                      type="button"
                      disabled={!product.available}
                      onClick={() => changeQty(product.id, 1)}
                      className={clsx(
                        "relative flex items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3 text-left transition",
                        qty ? "border-ink ring-1 ring-ink" : "border-stone-200 hover:border-stone-300",
                        !product.available && "cursor-not-allowed opacity-45"
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{product.name}</span>
                        <span className="text-[13px] text-stone-500">{product.available ? money(product.price) : t.soldOut}</span>
                      </span>
                      {qty ? (
                        <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-saffron px-2 text-xs font-bold text-ink">{qty}</span>
                      ) : (
                        <Plus className="h-4 w-4 text-stone-400" />
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
          <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder={t.note} />
        </div>

        {/* Cart */}
        <div className="border-t border-stone-200/70 bg-white p-6 md:border-l md:border-t-0">
          <h3 className="text-sm font-semibold">{t.cart}</h3>
          {items.length ? (
            <ul className="mt-3 space-y-2.5">
              {items.map((item) => (
                <li key={item.productId} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium">{item.name}</p>
                    <p className="text-xs text-stone-500">{money(item.price * item.qty)}</p>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-0.5">
                    <button type="button" onClick={() => changeQty(item.productId, -1)} className="flex h-6 w-6 items-center justify-center rounded-md hover:bg-white">
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center text-xs font-bold tabular-nums">{item.qty}</span>
                    <button type="button" onClick={() => changeQty(item.productId, 1)} className="flex h-6 w-6 items-center justify-center rounded-md hover:bg-white">
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-6 flex flex-col items-center text-center text-[13px] text-stone-400">
              <ShoppingBag className="mb-2 h-6 w-6" />
              {t.emptyCart}
            </div>
          )}

          <dl className="mt-5 space-y-1.5 border-t border-stone-100 pt-4 text-[13px]">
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
            <div className="flex justify-between pt-1 text-sm font-semibold">
              <dt>{t.total}</dt>
              <dd className="tabular-nums">{money(subtotal + deliveryFee)}</dd>
            </div>
          </dl>

          <p className="mt-5 text-xs font-semibold text-stone-500">{t.paymentMethod}</p>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {(["cash", "card", "transfer", "online"] as const).map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => setPayment(method)}
                className={clsx(
                  "rounded-lg border px-2 py-1.5 text-xs font-semibold transition",
                  payment === method ? "border-ink bg-ink text-white" : "border-stone-200 text-stone-600 hover:border-stone-300"
                )}
              >
                {t.payment[method]}
              </button>
            ))}
          </div>
          <label className="mt-4 flex cursor-pointer items-center gap-2 text-[13px] font-medium">
            <input type="checkbox" checked={paid} onChange={(event) => setPaid(event.target.checked)} className="h-4 w-4 accent-ink" />
            {t.alreadyPaid}
          </label>
        </div>
      </div>
    </Drawer>
  );
}
