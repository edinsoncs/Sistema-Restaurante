import type { Metadata } from "next";
import { Panel } from "@/components/panel/panel";

export const metadata: Metadata = { title: "Panel · Sistema Restaurante" };

export default function PanelPage() {
  return <Panel />;
}
