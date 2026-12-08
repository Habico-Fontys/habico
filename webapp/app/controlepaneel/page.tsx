import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { isBeheerder } from "@/app/api/auth/_lib/beheerder";
import { leesHuidigeSessie } from "@/app/api/auth/_lib/huidigeSessie";
import { haalLaatsteMetingOp } from "@/app/api/bin/measurements/_lib/opslag";
import { Controlepaneel } from "./_components/Controlepaneel";

// Blocking on purpose: the admin check must finish before anything is sent, so non-admins get a real 404.
export const instant = false;

export const metadata: Metadata = {
  title: "Controlepaneel | Habico",
  robots: { index: false, follow: false },
};

export default async function ControlepaneelPagina() {
  // The session check reads the clock; that must happen per request, not while prerendering.
  await connection();
  if (!(await isBeheerder(await leesHuidigeSessie()))) notFound();
  const laatste = await haalLaatsteMetingOp();
  return <Controlepaneel beginVulgraad={laatste?.vulgraad ?? 0} />;
}
