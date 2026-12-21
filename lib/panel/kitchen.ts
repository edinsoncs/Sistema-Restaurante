import type { BusinessType } from "@/lib/installer";
import type { Course, OrderItem, PanelData, Product, Station } from "@/lib/panel/types";

export const courses: Course[] = ["drinks", "starter", "main", "dessert"];

/** Default prep stations for a business type. Ids are stable: hot, cold, oven, bar. */
export function defaultStations(type: BusinessType, english: boolean): Station[] {
  const name = (es: string, en: string) => (english ? en : es);
  const hot: Station = { id: "hot", name: name("Cocina caliente", "Hot line"), printer: "80mm" };
  const cold: Station = { id: "cold", name: name("Cocina fría", "Cold line"), printer: "80mm" };
  const oven: Station = { id: "oven", name: name("Horno", "Oven"), printer: "80mm" };
  const bar: Station = { id: "bar", name: name("Barra", "Bar"), printer: "58mm" };
  switch (type) {
    case "pizzeria":
      return [oven, hot, cold, bar];
    case "bakery":
      return [oven, cold, bar];
    case "cafe":
      return [{ ...bar, name: name("Barra de café", "Coffee bar") }, { ...hot, name: name("Cocina", "Kitchen") }, cold];
    case "bar":
      return [bar, { ...hot, name: name("Cocina", "Kitchen") }];
    case "foodTruck":
    case "darkKitchen":
    case "fastFood":
      return [{ ...hot, name: name("Cocina", "Kitchen") }, cold, bar];
    default:
      return [hot, cold, bar];
  }
}

const drinkWords = /(bebida|drink|trago|cocktail|cóctel|coctel|cerveza|beer|café|cafe|coffee|vino|wine|jugo|juice|frapp|soda|kombucha)/i;
const pizzaWords = /(pizza|horno|oven|pan(es)?\b|bread)/i;
const coldWords = /(postre|dessert|ensalada|salad|pasteler|pastry|bakery|helado|ice cream|frí|cold)/i;
const starterWords = /(entrada|starter|picoteo|bite|acompañamiento|side|tapa|appetizer)/i;
const dessertWords = /(postre|dessert|helado|ice cream)/i;

export function defaultStationFor(category: string, stations: Station[]): string {
  const has = (id: string) => stations.some((station) => station.id === id);
  const first = stations[0]?.id ?? "hot";
  if (drinkWords.test(category) && has("bar")) return "bar";
  if (pizzaWords.test(category) && has("oven")) return "oven";
  if (coldWords.test(category) && has("cold")) return "cold";
  return has("hot") ? "hot" : first;
}

export function defaultCourseFor(category: string): Course {
  if (drinkWords.test(category)) return "drinks";
  if (dessertWords.test(category)) return "dessert";
  if (starterWords.test(category)) return "starter";
  return "main";
}

export function productCourse(product: Pick<Product, "category" | "course">): Course {
  return product.course ?? defaultCourseFor(product.category);
}

/** Station an item is routed to (item override → product → category default). */
export function itemStation(item: OrderItem, data: Pick<PanelData, "products" | "stations">): string {
  if (item.station && data.stations.some((station) => station.id === item.station)) return item.station;
  const product = data.products.find((entry) => entry.id === item.productId);
  if (product && data.stations.some((station) => station.id === product.station)) return product.station;
  return defaultStationFor(product?.category ?? item.name, data.stations);
}

export function itemCourse(item: OrderItem, data: Pick<PanelData, "products">): Course {
  if (item.course) return item.course;
  const product = data.products.find((entry) => entry.id === item.productId);
  return product ? productCourse(product) : "main";
}

/** Fills station / course on order items from the menu so tickets route correctly. */
export function enrichItems(items: OrderItem[], data: Pick<PanelData, "products" | "stations">): OrderItem[] {
  return items.map((item) => ({ ...item, station: itemStation(item, data), course: itemCourse(item, data) }));
}

/** Sorts items by course then seat (shared last) — the order a ticket is read in the kitchen. */
export function sortForTicket(items: OrderItem[]): OrderItem[] {
  return [...items].sort(
    (a, b) => courses.indexOf(a.course ?? "main") - courses.indexOf(b.course ?? "main") || (a.seat || 99) - (b.seat || 99)
  );
}

export function seatLabel(seat: number | undefined, sharedLabel: string) {
  return seat ? `A${seat}` : sharedLabel;
}
