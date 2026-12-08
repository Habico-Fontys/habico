import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { isAdmin } from "@/app/api/auth/_lib/admin";
import { readCurrentSession } from "@/app/api/auth/_lib/currentSession";
import { fetchLatestMeasurement } from "@/app/api/bin/measurements/_lib/storage";
import { ControlPanel } from "./_components/ControlPanel";

// Blocking on purpose: the admin check must finish before anything is sent, so non-admins get a real 404.
export const instant = false;

export const metadata: Metadata = {
  title: "Control panel | Habico",
  robots: { index: false, follow: false },
};

export default async function ControlPanelPage() {
  // The session check reads the clock; that must happen per request, not while prerendering.
  await connection();
  if (!isAdmin(await readCurrentSession())) notFound();
  const latest = await fetchLatestMeasurement();
  return <ControlPanel initialFillLevel={latest?.vulgraad ?? 0} />;
}
