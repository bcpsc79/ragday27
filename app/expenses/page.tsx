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
  void_reason: string | null;
};

type Holder = {
  name: string;
  money_in: number;
  spent: number;
  holding: number;
};

type Correction = {
  id: string;
  made_on: string;
  name: string;
  amount: number;
  note: string;
};

type Transfer = {
  id: string;
  made_on: string;
  from_name: string;
  to_name: string;
  amount: number;
  note: string;
};

async function Ledger() {
  const supabase = await createClient();
  const [totals, expenses, holders, corrections, transfers] = await Promise.all([
    supabase.rpc("public_totals").single(),
    supabase.rpc("public_expenses"),
    supabase.rpc("public_holders"),
    supabase.rpc("public_corrections"),
    supabase.rpc("public_transfers"),
  ]);
  if (totals.error || expenses.error) {
    return <p>The expense list isn’t available right now. Check back soon.</p>;
  }
  const { collected, spent } = totals.data as Totals;

  return (
    <>
      <Tiles
        items={[
          { label: "Came in", value: collected },
          { label: "Spent", value: spent },
          { label: "Left", value: collected - spent },
        ]}
      />
      {!holders.error && (
        <>
          <h2>Who has the money</h2>
          <p>
            Money in is cash taken from students plus money handed over by the
            admin. For the admin it is what students paid by bKash, less what
            was handed to the team. Holding is money in minus spent.
          </p>
          <Table
            empty="Nobody is holding money yet."
            head={["Name", "Money in", "Spent", "Holding"]}
            rows={(holders.data as Holder[]).map((holder, index) => ({
              key: `${index}-${holder.name}`,
              cells: [
                holder.name,
                taka(holder.money_in),
                taka(holder.spent),
                taka(holder.holding),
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
            expense.void_reason ? (
              <>
                <span className="rd-admin-struck">{expense.title}</span>
                <br />
                Voided: {expense.void_reason}
              </>
            ) : (
              expense.title
            ),
            expense.category,
            expense.spent_by,
            <span
              className={expense.void_reason ? "rd-admin-struck" : undefined}
              key="amount"
            >
              {taka(expense.amount)}
            </span>,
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

      {!corrections.error && (corrections.data as Correction[]).length > 0 && (
        <>
          <h2>Corrections</h2>
          <p>
            When the cash a person holds did not match the records, the admin
            counted it and fixed the balance here, with the reason.
          </p>
          <Table
            empty=""
            head={["Date", "Name", "Change", "Reason"]}
            rows={(corrections.data as Correction[]).map((row) => ({
              key: row.id,
              cells: [day(row.made_on), row.name, taka(row.amount), row.note],
            }))}
          />
        </>
      )}

      {!transfers.error && (transfers.data as Transfer[]).length > 0 && (
        <>
          <h2>Money transfers</h2>
          <p>Cash passed from one person on the team to another.</p>
          <Table
            empty=""
            head={["Date", "From", "To", "Amount", "Note"]}
            rows={(transfers.data as Transfer[]).map((row) => ({
              key: row.id,
              cells: [
                day(row.made_on),
                row.from_name,
                row.to_name,
                taka(row.amount),
                row.note,
              ],
            }))}
          />
        </>
      )}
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
