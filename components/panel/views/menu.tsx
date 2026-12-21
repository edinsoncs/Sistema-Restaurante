"use client";

import { useState } from "react";
import clsx from "clsx";
import { Plus, Trash2 } from "lucide-react";
import { fill } from "@/lib/panel/i18n";
import { courses, defaultCourseFor, defaultStationFor, productCourse } from "@/lib/panel/kitchen";
import { uid } from "@/lib/panel/store";
import type { Course, Product } from "@/lib/panel/types";
import { Button, Card, Input, Toggle, usePanel } from "@/components/panel/shared";

export function MenuView() {
  const { data, update, t } = usePanel();
  const categories = Array.from(new Set(data.products.map((product) => product.category)));
  const [name, setName] = useState("");
  const [category, setCategory] = useState(categories[0] ?? "");
  const [price, setPrice] = useState("");

  function patch(id: string, value: Partial<Product>) {
    update((draft) => ({ ...draft, products: draft.products.map((product) => (product.id === id ? { ...product, ...value } : product)) }));
  }

  function add(event: React.FormEvent) {
    event.preventDefault();
    const amount = Number(price);
    if (!name.trim() || !category.trim() || !Number.isFinite(amount) || amount < 0) return;
    update((draft) => ({
      ...draft,
      products: [
        ...draft.products,
        {
          id: uid(),
          name: name.trim(),
          category: category.trim(),
          price: amount,
          available: true,
          // Same category → same station as its siblings; otherwise guess from the name.
          station: draft.products.find((product) => product.category === category.trim())?.station ?? defaultStationFor(category, draft.stations),
          course: draft.products.find((product) => product.category === category.trim())?.course ?? defaultCourseFor(category)
        }
      ]
    }));
    setName("");
    setPrice("");
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        {categories.map((group) => {
          const items = data.products.filter((product) => product.category === group);
          return (
            <Card key={group} className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3.5">
                <h3 className="font-display text-xl font-medium">{group}</h3>
                <span className="text-xs text-stone-500">{fill(t.productsCount, { n: items.length })}</span>
              </div>
              <ul className="divide-y divide-stone-100">
                {items.map((product) => (
                  <li key={product.id} className={clsx("flex items-center gap-4 px-5 py-3", !product.available && "bg-stone-50/80")}>
                    <span className={clsx("min-w-0 flex-1 truncate text-sm font-medium", !product.available && "text-stone-400 line-through")}>{product.name}</span>
                    {!product.available ? <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-600">{t.soldOut}</span> : null}
                    <select
                      value={productCourse(product)}
                      aria-label={t.config.course}
                      title={t.config.course}
                      onChange={(event) => patch(product.id, { course: event.target.value as Course })}
                      className="hidden h-8 rounded-lg border border-stone-200 bg-white px-2 text-xs font-medium text-stone-600 outline-none transition hover:border-stone-300 focus:border-ink md:block"
                    >
                      {courses.map((course) => (
                        <option key={course} value={course}>
                          {t.courses[course]}
                        </option>
                      ))}
                    </select>
                    <select
                      value={product.station}
                      aria-label={t.config.station}
                      title={t.config.station}
                      data-testid="product-station"
                      onChange={(event) => patch(product.id, { station: event.target.value })}
                      className="h-8 max-w-[9.5rem] rounded-lg border border-stone-200 bg-stone-50 px-2 text-xs font-semibold text-ink outline-none transition hover:border-stone-300 focus:border-ink"
                    >
                      {data.stations.map((station) => (
                        <option key={station.id} value={station.id}>
                          {station.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      defaultValue={product.price}
                      aria-label={t.price}
                      onBlur={(event) => {
                        const value = Number(event.target.value);
                        if (Number.isFinite(value) && value >= 0) patch(product.id, { price: value });
                      }}
                      className="h-9 w-24 rounded-lg border border-transparent bg-transparent px-2 text-right text-sm font-semibold tabular-nums outline-none transition hover:border-stone-200 focus:border-ink focus:bg-white"
                    />
                    <Toggle checked={product.available} label={t.availableNow} onChange={(value) => patch(product.id, { available: value })} />
                    <button
                      type="button"
                      title={t.remove}
                      onClick={() => update((draft) => ({ ...draft, products: draft.products.filter((item) => item.id !== product.id) }))}
                      className="rounded-lg p-1.5 text-stone-300 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>

      <Card className="h-fit p-5 xl:sticky xl:top-28">
        <h3 className="text-sm font-semibold">{t.addProduct}</h3>
        <form onSubmit={add} className="mt-4 space-y-3">
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder={t.productName} />
          <Input list="menu-categories" value={category} onChange={(event) => setCategory(event.target.value)} placeholder={t.category} />
          <datalist id="menu-categories">
            {categories.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          <Input type="number" min={0} step="0.1" value={price} onChange={(event) => setPrice(event.target.value)} placeholder={`${t.price} (${data.settings.currency})`} />
          <Button type="submit" className="w-full" disabled={!name.trim() || !category.trim() || price === ""}>
            <Plus className="h-4 w-4" />
            {t.add}
          </Button>
        </form>
      </Card>
    </div>
  );
}
