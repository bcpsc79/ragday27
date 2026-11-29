import type { Metadata } from "next";
import { Suspense } from "react";
import { Table, Tiles } from "@/components/admin/parts";
import { Footer } from "@/components/home/footer";
import { Header } from "@/components/home/header";
import { Block } from "@/components/home/home-page";
import { day, taka } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import "@/components/home/home.css";
import "@/components/admin/admin.css";

export const metadata: Metadata = {
  title: "Expenses - Rag Day 27",
  description: "Where the Rag Day 27 money goes.",
};

type Totals = { collected: number; spent: number };

type Expense = {
  id: string;
  title: string;
  category: string;
  amount: number;
  spent_on: string;
};

async function Ledger() {
  const supabase = await createClient();
  const [totals, expenses] = await Promise.all([
    supabase.rpc("public_totals").single(),
    supabase.rpc("public_expenses"),
  ]);
  if (totals.error || expenses.error) {
    return <p>The expense list isn’t available right now. Check back soon.</p>;
  }
  const { collected, spent } = totals.data as Totals;

  return (
    <>
      <Tiles
        items={[
          { label: "Collected", value: collected },
          { label: "Spent", value: spent },
          { label: "Left", value: collected - spent },
        ]}
      />
      <Table
        empty="Nothing spent yet."
        head={["Date", "Spent on", "Category", "Amount"]}
        rows={(expenses.data as Expense[]).map((expense) => ({
          key: expense.id,
          cells: [
            day(expense.spent_on),
            expense.title,
            expense.category,
            taka(expense.amount),
          ],
        }))}
      />
    </>
  );
}

export default function ExpensesPage() {
  return (
    <div className="rd-page rd-redesign rd-default">
      <Header alwaysShowLogo />
      <div className="rd-main-content-wrapper">
        <main>
          <Block>
            <div className="rd-admin-main">
              <h1>Every taka</h1>
              <p>Money collected from our batch, and what it was spent on.</p>
              <Suspense fallback={<p>Loading...</p>}>
                <Ledger />
              </Suspense>
            </div>
          </Block>
        </main>
        <Footer />
      </div>
    </div>
  );
}
