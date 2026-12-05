import type { Metadata } from "next";
import { unwrap } from "@/components/admin/parts";
import { SupplyBoard } from "@/components/supply/supply-board";
import "@/components/supply/supply.css";
import { requireStaff } from "@/lib/auth";
import type { RosterPayload } from "@/lib/supply";

export const metadata: Metadata = { title: "Supply - Rag Day 27" };

export default async function Supply() {
  const { supabase, staff } = await requireStaff();
  // Loaded here so the first screen is not empty. The browser keeps it fresh.
  const initial = unwrap<RosterPayload>(await supabase.rpc("supply_roster"));

  return (
    <>
      <h1>Supply</h1>
      <p>
        Search a roll, ID number or name, then press Give when the student takes
        an item. Every phone on the team sees it within a couple of seconds.
      </p>
      <SupplyBoard
        initial={initial}
        me={{ name: staff.full_name, admin: staff.role === "admin" }}
      />
    </>
  );
}
