import type { Metadata } from "next";
import { HomePage } from "@/components/home/home-page";
import "@/components/home/home.css";

export const metadata: Metadata = {
  title: "Rag Day 27 - BCPSC SSC 27",
  description:
    "Rag Day 27 for the SSC 27 batch of Bogura Cantonment Public School & College, 15 December 2026. Register and see exactly where the money goes.",
};

export default function Home() {
  return <HomePage />;
}
