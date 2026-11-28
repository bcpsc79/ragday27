import type { Metadata } from "next";
import { HomePage } from "@/components/home/home-page";
import "@/components/home/home.css";

export const metadata: Metadata = {
  title: "Welcome to Mozilla Foundation - Mozilla Foundation",
  description:
    "With over two decades of global impact, Mozilla Foundation continues to lead the movement for a better technology future,powered by people, open by design, and fueled by imagination.",
};

export default function Home() {
  return <HomePage />;
}
