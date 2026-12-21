"use client";

import { useState } from "react";
import clsx from "clsx";
import { Lock, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { modulesFor } from "@/lib/panel/config";
import { uid } from "@/lib/panel/store";
import type { StaffMember, StaffRole } from "@/lib/panel/types";
import { Button, Card, CardHeader, Input, Select, Toggle, usePanel } from "@/components/panel/shared";

const roleTone: Record<StaffRole, string> = {
  owner: "bg-ink text-saffron",
  manager: "bg-sky-50 text-sky-700",
  cashier: "bg-emerald-50 text-emerald-700",
  kitchen: "bg-orange-50 text-orange-700",
  driver: "bg-violet-50 text-violet-700",
  waiter: "bg-amber-50 text-amber-800"
};

export function TeamView() {
  const { data, update, t, profile } = usePanel();
  const modules = modulesFor(profile);
  const [name, setName] = useState("");
  const [role, setRole] = useState<StaffRole>(profile.roles.includes("cashier") ? "cashier" : profile.roles[1]);
  const [phone, setPhone] = useState("");

  function patch(id: string, value: Partial<StaffMember>) {
    update((draft) => ({ ...draft, staff: draft.staff.map((member) => (member.id === id ? { ...member, ...value } : member)) }));
  }

  function add(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    update((draft) => ({ ...draft, staff: [...draft.staff, { id: uid(), name: name.trim(), role, phone: phone.trim(), active: true }] }));
    setName("");
    setPhone("");
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <CardHeader title={`${t.people} · ${data.staff.length}`} />
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-stone-100 bg-stone-50/60 text-left text-xs font-semibold text-stone-500">
                  <th className="px-5 py-2.5">{t.name}</th>
                  <th className="px-3 py-2.5">{t.role}</th>
                  <th className="px-3 py-2.5">{t.phone}</th>
                  <th className="px-3 py-2.5">{t.active}</th>
                  <th className="px-3 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {data.staff.map((member) => {
                  const isOwner = member.role === "owner";
                  return (
                    <tr key={member.id} className={clsx(!member.active && "opacity-50")}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <span className={clsx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold", roleTone[member.role])}>
                            {member.name.slice(0, 1).toUpperCase()}
                          </span>
                          <span className="font-medium">{member.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        {isOwner ? (
                          <span className={clsx("rounded-md px-2 py-1 text-xs font-semibold", roleTone.owner)}>{t.roles.owner}</span>
                        ) : (
                          <select
                            value={member.role}
                            onChange={(event) => patch(member.id, { role: event.target.value as StaffRole })}
                            className="h-8 rounded-lg border border-stone-200 bg-white px-2 text-[13px] outline-none focus:border-ink"
                          >
                            {profile.roles
                              .filter((item) => item !== "owner")
                              .map((item) => (
                                <option key={item} value={item}>
                                  {t.roles[item]}
                                </option>
                              ))}
                          </select>
                        )}
                      </td>
                      <td className="px-3 py-3 text-[13px] text-stone-500">{member.phone || "—"}</td>
                      <td className="px-3 py-3">{isOwner ? <Lock className="h-4 w-4 text-stone-300" /> : <Toggle checked={member.active} label={t.active} onChange={(value) => patch(member.id, { active: value })} />}</td>
                      <td className="px-3 py-3 text-right">
                        {!isOwner ? (
                          <button
                            type="button"
                            title={t.remove}
                            onClick={() => update((draft) => ({ ...draft, staff: draft.staff.filter((item) => item.id !== member.id) }))}
                            className="rounded-lg p-1.5 text-stone-300 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="h-fit p-5">
          <h3 className="text-sm font-semibold">{t.addPerson}</h3>
          <form onSubmit={add} className="mt-4 space-y-3">
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder={t.name} />
            <Select value={role} onChange={(event) => setRole(event.target.value as StaffRole)}>
              {profile.roles
                .filter((item) => item !== "owner")
                .map((item) => (
                  <option key={item} value={item}>
                    {t.roles[item]}
                  </option>
                ))}
            </Select>
            <Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder={t.phone} />
            <Button type="submit" className="w-full" disabled={!name.trim()}>
              <Plus className="h-4 w-4" />
              {t.add}
            </Button>
          </form>
        </Card>
      </div>

      <Card className="overflow-hidden pb-2">
        <CardHeader title={t.permissions} hint={t.permissionsHint} />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y border-stone-100 bg-stone-50/60 text-xs font-semibold text-stone-500">
                <th className="px-5 py-2.5 text-left">{t.role}</th>
                {modules.map((module) => (
                  <th key={module} className="whitespace-nowrap px-3 py-2.5 text-center">
                    {t.modules[module]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {profile.roles.map((item) => (
                <tr key={item}>
                  <td className="px-5 py-3">
                    <span className={clsx("rounded-md px-2 py-1 text-xs font-semibold", roleTone[item])}>{t.roles[item]}</span>
                  </td>
                  {modules.map((module) => {
                    const locked = item === "owner";
                    const checked = locked || data.permissions[item]?.includes(module);
                    return (
                      <td key={module} className="px-3 py-3 text-center">
                        <button
                          type="button"
                          disabled={locked}
                          title={locked ? t.ownerLocked : undefined}
                          aria-pressed={checked}
                          onClick={() =>
                            update((draft) => {
                              const current = draft.permissions[item] ?? [];
                              const next = current.includes(module) ? current.filter((value) => value !== module) : [...current, module];
                              return { ...draft, permissions: { ...draft.permissions, [item]: next } };
                            })
                          }
                          className={clsx(
                            "inline-flex h-7 w-7 items-center justify-center rounded-lg border transition",
                            checked ? "border-ink bg-ink text-white" : "border-stone-200 bg-white text-transparent hover:border-stone-400",
                            locked && "cursor-not-allowed opacity-60"
                          )}
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
