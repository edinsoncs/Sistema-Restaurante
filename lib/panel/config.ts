import type { BusinessType } from "@/lib/installer";
import type { Channel, Fulfillment, Module, OrderStatus, StaffRole } from "@/lib/panel/types";

type MenuTemplate = { category: [string, string]; items: [string, string, number][] }[];

export type BusinessProfile = {
  /** Order of fulfillment options, the first one is the default for new orders. */
  fulfillments: Fulfillment[];
  channels: Channel[];
  /** Kitchen flow. "onTheWay" only applies to delivery orders. */
  flow: OrderStatus[];
  hasTables: boolean;
  hasDelivery: boolean;
  /** Modules shown first in the navigation after "overview". */
  focus: Module[];
  roles: StaffRole[];
  menu: MenuTemplate;
};

const deliveryFlow: OrderStatus[] = ["new", "preparing", "ready", "onTheWay", "delivered"];

export const profiles: Record<BusinessType, BusinessProfile> = {
  pizzeria: {
    fulfillments: ["delivery", "pickup", "dineIn"],
    channels: ["phone", "web", "apps", "counter", "waiter"],
    flow: ["new", "preparing", "oven", "ready", "onTheWay", "delivered"],
    hasTables: true,
    hasDelivery: true,
    focus: ["orders", "delivery", "online", "sales"],
    roles: ["owner", "manager", "cashier", "kitchen", "driver", "waiter"],
    menu: [
      {
        category: ["Pizzas", "Pizzas"],
        items: [
          ["Margarita", "Margherita", 11],
          ["Pepperoni", "Pepperoni", 13],
          ["Napolitana", "Neapolitan", 12],
          ["Cuatro quesos", "Four cheese", 14],
          ["Hawaiana", "Hawaiian", 13],
          ["Vegetariana", "Veggie", 12]
        ]
      },
      { category: ["Entradas", "Starters"], items: [["Pan de ajo", "Garlic bread", 5], ["Alitas BBQ", "BBQ wings", 9]] },
      { category: ["Bebidas", "Drinks"], items: [["Bebida 1,5 L", "Soda 1.5 L", 3.5], ["Cerveza", "Beer", 4]] },
      { category: ["Postres", "Desserts"], items: [["Tiramisú", "Tiramisu", 6]] }
    ]
  },
  restaurant: {
    fulfillments: ["dineIn", "pickup", "delivery"],
    channels: ["waiter", "phone", "web", "apps", "counter"],
    flow: deliveryFlow,
    hasTables: true,
    hasDelivery: true,
    focus: ["tables", "orders", "sales", "delivery"],
    roles: ["owner", "manager", "cashier", "kitchen", "waiter", "driver"],
    menu: [
      { category: ["Entradas", "Starters"], items: [["Empanadas", "Empanadas", 6], ["Ensalada de la casa", "House salad", 8]] },
      {
        category: ["Fondos", "Mains"],
        items: [
          ["Pollo grillado", "Grilled chicken", 15],
          ["Pasta al pesto", "Pesto pasta", 14],
          ["Lomo a lo pobre", "Steak & fries", 18],
          ["Pescado del día", "Catch of the day", 17]
        ]
      },
      { category: ["Bebidas", "Drinks"], items: [["Jugo natural", "Fresh juice", 4], ["Copa de vino", "Glass of wine", 6]] },
      { category: ["Postres", "Desserts"], items: [["Flan casero", "Homemade flan", 5]] }
    ]
  },
  cafe: {
    fulfillments: ["pickup", "dineIn", "delivery"],
    channels: ["counter", "web", "apps", "phone"],
    flow: deliveryFlow,
    hasTables: true,
    hasDelivery: true,
    focus: ["orders", "online", "sales", "menu"],
    roles: ["owner", "manager", "cashier", "kitchen", "driver", "waiter"],
    menu: [
      {
        category: ["Café", "Coffee"],
        items: [
          ["Espresso", "Espresso", 2.5],
          ["Americano", "Americano", 3],
          ["Cappuccino", "Cappuccino", 3.8],
          ["Latte", "Latte", 4]
        ]
      },
      { category: ["Pastelería", "Bakery"], items: [["Croissant", "Croissant", 3], ["Muffin", "Muffin", 3.2], ["Tostado", "Toastie", 5]] },
      { category: ["Bebidas frías", "Cold drinks"], items: [["Jugo natural", "Fresh juice", 4], ["Frappé", "Frappé", 4.8]] }
    ]
  },
  bar: {
    fulfillments: ["dineIn", "pickup"],
    channels: ["waiter", "counter", "phone"],
    flow: ["new", "preparing", "ready", "delivered"],
    hasTables: true,
    hasDelivery: false,
    focus: ["tables", "orders", "sales", "menu"],
    roles: ["owner", "manager", "cashier", "kitchen", "waiter"],
    menu: [
      { category: ["Tragos", "Cocktails"], items: [["Pisco sour", "Pisco sour", 7], ["Mojito", "Mojito", 8], ["Gin tonic", "Gin & tonic", 9]] },
      { category: ["Cervezas", "Beers"], items: [["Schop", "Draft beer", 5], ["Artesanal", "Craft beer", 6.5]] },
      { category: ["Picoteo", "Bites"], items: [["Papas fritas", "Fries", 6], ["Nachos", "Nachos", 9], ["Tabla de quesos", "Cheese board", 14]] }
    ]
  },
  fastFood: {
    fulfillments: ["pickup", "delivery", "dineIn"],
    channels: ["counter", "web", "apps", "phone"],
    flow: deliveryFlow,
    hasTables: true,
    hasDelivery: true,
    focus: ["orders", "delivery", "online", "sales"],
    roles: ["owner", "manager", "cashier", "kitchen", "driver"],
    menu: [
      {
        category: ["Hamburguesas", "Burgers"],
        items: [["Clásica", "Classic", 8], ["Doble queso", "Double cheese", 10], ["Pollo crispy", "Crispy chicken", 9]]
      },
      { category: ["Combos", "Combos"], items: [["Combo clásico", "Classic combo", 11]] },
      { category: ["Acompañamientos", "Sides"], items: [["Papas fritas", "Fries", 3.5], ["Aros de cebolla", "Onion rings", 4]] },
      { category: ["Bebidas", "Drinks"], items: [["Bebida", "Soda", 2.5], ["Malteada", "Milkshake", 5]] }
    ]
  },
  bakery: {
    fulfillments: ["pickup", "delivery"],
    channels: ["counter", "web", "phone"],
    flow: deliveryFlow,
    hasTables: false,
    hasDelivery: true,
    focus: ["orders", "online", "menu", "sales"],
    roles: ["owner", "manager", "cashier", "kitchen", "driver"],
    menu: [
      { category: ["Panes", "Bread"], items: [["Marraqueta (kg)", "French roll (kg)", 3], ["Pan integral", "Wholegrain loaf", 4]] },
      {
        category: ["Pastelería", "Pastry"],
        items: [["Torta de chocolate (porción)", "Chocolate cake (slice)", 4.5], ["Kuchen", "Fruit tart", 4], ["Alfajor", "Alfajor", 2]]
      },
      { category: ["Encargos", "Pre-orders"], items: [["Torta entera", "Whole cake", 28]] },
      { category: ["Café", "Coffee"], items: [["Café", "Coffee", 2.5]] }
    ]
  },
  foodTruck: {
    fulfillments: ["pickup"],
    channels: ["counter", "web"],
    flow: ["new", "preparing", "ready", "delivered"],
    hasTables: false,
    hasDelivery: false,
    focus: ["orders", "online", "sales", "menu"],
    roles: ["owner", "manager", "cashier", "kitchen"],
    menu: [
      { category: ["Principales", "Mains"], items: [["Taco al pastor", "Al pastor taco", 3.5], ["Burrito", "Burrito", 9], ["Quesadilla", "Quesadilla", 7]] },
      { category: ["Bebidas", "Drinks"], items: [["Agua fresca", "Agua fresca", 3]] }
    ]
  },
  darkKitchen: {
    fulfillments: ["delivery", "pickup"],
    channels: ["apps", "web", "phone"],
    flow: deliveryFlow,
    hasTables: false,
    hasDelivery: true,
    focus: ["orders", "delivery", "online", "sales"],
    roles: ["owner", "manager", "kitchen", "driver"],
    menu: [
      { category: ["Bowls", "Bowls"], items: [["Bowl teriyaki", "Teriyaki bowl", 12], ["Poke de salmón", "Salmon poke", 14]] },
      { category: ["Wraps", "Wraps"], items: [["Wrap de pollo", "Chicken wrap", 9]] },
      { category: ["Bebidas", "Drinks"], items: [["Kombucha", "Kombucha", 4]] }
    ]
  }
};

export const allModules: Module[] = ["overview", "orders", "delivery", "tables", "sales", "online", "menu", "team", "settings"];

export function modulesFor(profile: BusinessProfile): Module[] {
  const available = allModules.filter(
    (module) => (module !== "delivery" || profile.hasDelivery) && (module !== "tables" || profile.hasTables)
  );
  const ordered = ["overview", ...profile.focus, ...available] as Module[];
  return ordered.filter((module, index) => available.includes(module) && ordered.indexOf(module) === index);
}

export const defaultPermissions: Record<StaffRole, Module[]> = {
  owner: allModules,
  manager: ["overview", "orders", "delivery", "tables", "sales", "online", "menu", "settings"],
  cashier: ["overview", "orders", "delivery", "tables"],
  kitchen: ["orders"],
  driver: ["delivery"],
  waiter: ["orders", "tables"]
};

/** Next status in the flow for a given order; pickup / dine-in orders skip "onTheWay". */
export function nextStatus(flow: OrderStatus[], fulfillment: Fulfillment, status: OrderStatus): OrderStatus | null {
  const steps = flow.filter((step) => step !== "onTheWay" || fulfillment === "delivery");
  const index = steps.indexOf(status);
  if (index === -1 || index === steps.length - 1) return null;
  return steps[index + 1];
}

export const activeStatuses: OrderStatus[] = ["new", "preparing", "oven", "ready", "onTheWay"];
