import type { BusinessType, Language } from "@/lib/installer";

export type Fulfillment = "delivery" | "pickup" | "dineIn";
export type Channel = "counter" | "phone" | "web" | "apps" | "waiter";
export type OrderStatus = "new" | "preparing" | "oven" | "ready" | "onTheWay" | "delivered" | "cancelled";
export type PaymentMethod = "cash" | "card" | "online" | "transfer";
export type StaffRole = "owner" | "manager" | "cashier" | "kitchen" | "driver" | "waiter";
export type Module = "overview" | "orders" | "delivery" | "tables" | "sales" | "online" | "menu" | "team" | "settings";

/** Kitchen course, in the order it is usually served. */
export type Course = "drinks" | "starter" | "main" | "dessert";
export type PaperWidth = "80mm" | "58mm";

export type OrderItem = {
  productId: string;
  name: string;
  price: number;
  qty: number;
  /** Seat number (1..n). Undefined or 0 means shared. */
  seat?: number;
  course?: Course;
  note?: string;
  modifiers?: string[];
  /** When the item was fired ("marchar") to the kitchen. */
  sentAt?: number;
  /** Prep station id that cooks this item. */
  station?: string;
  /** Item bumped on the kitchen display. */
  doneAt?: number;
};

export type Order = {
  id: string;
  number: number;
  createdAt: number;
  updatedAt: number;
  channel: Channel;
  fulfillment: Fulfillment;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  address: string;
  table: string;
  note: string;
  items: OrderItem[];
  deliveryFee: number;
  total: number;
  payment: PaymentMethod;
  paid: boolean;
  driverId: string | null;
  statusTimes: Partial<Record<OrderStatus, number>>;
  /** Dine-in table session this order (kitchen round) belongs to. */
  sessionId?: string;
  waiterId?: string;
  tip?: number;
  /** How many times the kitchen ticket was printed. */
  printed?: number;
  demo?: boolean;
};

export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  available: boolean;
  /** Prep station id. */
  station: string;
  course?: Course;
};

export type StaffMember = {
  id: string;
  name: string;
  role: StaffRole;
  phone: string;
  active: boolean;
  demo?: boolean;
};

export type Station = {
  id: string;
  name: string;
  printer: PaperWidth | "none";
};

export type FloorArea = {
  id: string;
  name: string;
  /** Canvas size in floor units. */
  width: number;
  height: number;
};

export type TableShape = "square" | "rect" | "round";
export type DecorKind = "wall" | "bar" | "plant" | "door" | "kitchen" | "window" | "oven";

export type FloorItem = {
  id: string;
  areaId: string;
  kind: "table" | "decor";
  label: string;
  seats: number;
  shape: TableShape;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Degrees, clockwise. */
  rotation: number;
  color?: string;
  decor?: DecorKind;
};

export type Floor = { areas: FloorArea[]; items: FloorItem[] };

/** A party seated at one or more (merged) tables. Occupancy is independent from orders. */
export type TableSession = {
  id: string;
  tableIds: string[];
  guests: number;
  openedAt: number;
  waiterId?: string;
  note?: string;
  /** Items added to the check that have not been fired to the kitchen yet. */
  pending: OrderItem[];
  /** Pre-bill printed / check requested. */
  billAt?: number;
  demo?: boolean;
};

export type Settings = {
  acceptingOnline: boolean;
  pickupMinutes: number;
  deliveryMinutes: number;
  deliveryFee: number;
  minOrder: number;
  currency: string;
  tables: number;
  /** Printing & service. */
  expoTicket: boolean;
  ticketWidth: PaperWidth;
  printOnSend: boolean;
  receiptFooter: string;
  /** Percent, shown on receipts (prices include tax). */
  taxRate: number;
  /** Suggested tip / service charge percent on the pre-bill. */
  serviceCharge: number;
  /** Minutes after which a seated table is flagged. */
  longSeatedMinutes: number;
};

export type PanelData = {
  version: 2;
  businessType: BusinessType;
  language: Language;
  businessName: string;
  orders: Order[];
  products: Product[];
  staff: StaffMember[];
  permissions: Record<StaffRole, Module[]>;
  settings: Settings;
  nextOrderNumber: number;
  floor: Floor;
  sessions: TableSession[];
  stations: Station[];
};
