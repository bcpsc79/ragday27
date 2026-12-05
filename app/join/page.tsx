import type { Metadata } from "next";
import { JoinPage } from "@/components/join/join-page";
import "@/components/home/home.css";
import "@/components/acorn/acorn.css";
import "@/components/admin/admin.css";
import "@/components/join/join.css";

export const metadata: Metadata = {
  title: "Join In - Rag Day 27",
  description:
    "Put your name down for Rag Day 27, the SSC 27 batch of Bogura Cantonment Public School & College, 15 December 2026.",
};

export default function Join() {
  return <JoinPage />;
}
