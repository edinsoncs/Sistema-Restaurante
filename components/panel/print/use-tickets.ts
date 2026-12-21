"use client";

import { fill } from "@/lib/panel/i18n";
import { sessionLabel, sessionOrders } from "@/lib/panel/service";
import type { Order, PaymentMethod, TableSession } from "@/lib/panel/types";
import { printDocuments } from "@/components/panel/print/print";
import { deliveryDoc, preBillDoc, receiptDoc, stationDocs, type SplitMode, type TicketContext } from "@/components/panel/print/templates";
import { usePanel } from "@/components/panel/shared";

/** Ticket helpers bound to the current panel data. */
export function useTickets() {
  const { data, t, money, openPrint, update } = usePanel();
  const ctx: TicketContext = { data, t, money };

  function markPrinted(orderId: string) {
    update((draft) => ({ ...draft, orders: draft.orders.map((order) => (order.id === orderId ? { ...order, printed: (order.printed ?? 0) + 1 } : order)) }));
  }

  return {
    ctx,
    /** Preview of the station tickets for an order (reprint flag after the first print). */
    kitchen(order: Order) {
      const docs = stationDocs(order, ctx, { reprint: (order.printed ?? 0) > 0 });
      openPrint({ docs, title: `${t.print.comanda} #${order.number}` });
      markPrinted(order.id);
    },
    /** Direct print without preview (used by "print on send"). */
    kitchenDirect(order: Order, context: TicketContext = ctx) {
      printDocuments(stationDocs(order, context));
      markPrinted(order.id);
    },
    delivery(order: Order) {
      openPrint({ docs: [deliveryDoc(order, ctx)], title: `${t.print.deliveryTicket} #${order.number}` });
    },
    receipt(orders: Order[], payment: PaymentMethod, tip: number, label?: string) {
      openPrint({ docs: [receiptDoc(orders, ctx, { payment, tip, label })], title: t.print.receipt });
    },
    preBill(session: TableSession, split: SplitMode) {
      openPrint({ docs: [preBillDoc(session, ctx, split)], title: `${t.check.preBill} · ${fill(t.floor.tableN, { label: sessionLabel(data, session) })}` });
    },
    sessionKitchen(session: TableSession) {
      // Every round can be reprinted; the latest one is preselected.
      const orders = sessionOrders(data, session.id).sort((a, b) => b.createdAt - a.createdAt);
      const docs = orders.flatMap((order) =>
        stationDocs(order, ctx, { reprint: (order.printed ?? 0) > 0 }).map((doc) => (orders.length > 1 ? { ...doc, label: `${doc.label} · #${order.number}` } : doc))
      );
      const latest = orders[0];
      openPrint({
        docs,
        title: `${t.print.comanda} · ${fill(t.floor.tableN, { label: sessionLabel(data, session) })}`,
        selected: latest ? docs.filter((doc) => doc.id.startsWith(latest.id)).map((doc) => doc.id) : undefined
      });
      const ids = new Set(latest ? [latest.id] : []);
      update((draft) => ({ ...draft, orders: draft.orders.map((order) => (ids.has(order.id) ? { ...order, printed: (order.printed ?? 0) + 1 } : order)) }));
    }
  };
}
