"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="rd-admin-button rd-admin-button--solid"
      onClick={async () => {
        await createClient().auth.signOut();
        router.push("/auth/login");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}

export function AdminNav({ admin }: { admin: boolean }) {
  const path = usePathname();
  const links = [
    { label: "Overview", href: "/admin" },
    { label: "Supply", href: "/admin/supply" },
    { label: "Expenses", href: "/admin/expenses" },
    ...(admin
      ? [
          { label: "Students", href: "/admin/students" },
          { label: "Orders", href: "/admin/orders" },
          { label: "Money", href: "/admin/money" },
          { label: "Team", href: "/admin/team" },
          { label: "Settings", href: "/admin/settings" },
        ]
      : [
          { label: "Cash", href: "/admin/cash" },
          { label: "Money", href: "/admin/money" },
        ]),
    { label: "Photo", href: "/admin/photo" },
    { label: "Password", href: "/auth/update-password" },
  ];
  return (
    <nav className="rd-admin-nav">
      {links.map((link) => (
        <Link
          href={link.href}
          aria-current={path === link.href ? "page" : undefined}
          key={link.href}
        >
          {link.label}
        </Link>
      ))}
      <SignOutButton />
    </nav>
  );
}
