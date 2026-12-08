import type { Metadata } from "next";
import { ControlPanel } from "./_components/ControlPanel";

export const metadata: Metadata = {
  title: "Control panel | Habico",
  robots: { index: false, follow: false },
};

export default function ControlPanelPage() {
  return <ControlPanel />;
}
