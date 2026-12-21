import type { Metadata } from "next";
import { Storefront } from "@/components/store/storefront";

export const metadata: Metadata = { title: "Pedir online · Sistema Restaurante" };

export default function OrderPage() {
  return <Storefront />;
}
