import type { Metadata } from "next";
import { Suspense } from "react";
import { Table, Tiles } from "@/components/admin/parts";
import { Footer } from "@/components/home/footer";
import { Header } from "@/components/home/header";
import { ImageViewer } from "@/components/image-viewer";
import { Spinner } from "@/components/spinner";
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
  spent_by: string;
  receipt_url: string | null;
};

type Holder = { name: string; spent: number; money_left: number };

async function Ledger() {
  const supabase = await createClient();
  const [totals, expenses, holders] = await Promise.all([
    supabase.rpc("public_totals").single(),
    supabase.rpc("public_expenses"),
    supabase.rpc("public_holders"),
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
      {!holders.error && (
        <>
          <h2>Who has the money</h2>
          <Table
            empty="Nobody on the team is holding money yet."
            head={["Name", "Used", "Money left"]}
            rows={(holders.data as Holder[]).map((holder, index) => ({
              key: `${index}-${holder.name}`,
              cells: [
                holder.name,
                taka(holder.spent),
                taka(holder.money_left),
              ],
            }))}
          />
        </>
      )}

      <h2>What it was spent on</h2>
      <Table
        empty="Nothing spent yet."
        head={["Date", "Spent on", "Category", "Used by", "Amount", "Voucher"]}
        rows={(expenses.data as Expense[]).map((expense) => ({
          key: expense.id,
          cells: [
            day(expense.spent_on),
            expense.title,
            expense.category,
            expense.spent_by,
            taka(expense.amount),
            expense.receipt_url ? (
              <ImageViewer
                src={expense.receipt_url}
                alt={`Voucher for ${expense.title}`}
                title={expense.title}
              >
                View voucher
              </ImageViewer>
            ) : (
              "None"
            ),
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
              <Suspense
                fallback={<Spinner className="scaling-squares-spinner--page" />}
              >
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
