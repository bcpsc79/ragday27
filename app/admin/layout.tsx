/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { ReactNode, Suspense } from "react";
import { AdminNav, SignOutButton } from "@/components/admin/nav";
import { Avatar } from "@/components/admin/parts";
import { brand } from "@/components/home/content";
import { Spinner } from "@/components/spinner";
import { getSession } from "@/lib/auth";
import "@/components/home/home.css";
import "@/components/acorn/acorn.css";
import "@/components/admin/admin.css";

export const metadata: Metadata = {
  title: "Team - Rag Day 27",
  robots: { index: false },
};

async function Shell({ children }: { children: ReactNode }) {
  const { staff } = await getSession();

  if (!staff) {
    return (
      <main className="rd-admin-main">
        <h1>No access</h1>
        <p>This account isn’t on the team. Ask the admin to add you.</p>
        <div>
          <SignOutButton />
        </div>
      </main>
    );
  }

  return (
    <>
      <div className="rd-admin-bar">
        <div className="rd-admin-person">
          <Avatar url={staff.avatar_url} />
          <p>
            <strong>{staff.full_name}</strong> ({staff.role})
          </p>
        </div>
        <AdminNav admin={staff.role === "admin"} />
      </div>
      <main className="rd-admin-main">{children}</main>
    </>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="rd-page rd-redesign rd-default">
      <div className="rd-grid-container">
        <div className="rd-admin-bar">
          <Link href="/" aria-label={`${brand.name} homepage`}>
            <img src={brand.logo} alt={brand.name} width="145" height="19" />
          </Link>
        </div>
        <Suspense
          fallback={
            <main className="rd-admin-main">
              <Spinner className="scaling-squares-spinner--page" />
            </main>
          }
        >
          <Shell>{children}</Shell>
        </Suspense>
      </div>
    </div>
  );
}
