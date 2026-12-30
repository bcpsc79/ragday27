"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="rd-admin-button rd-admin-button--solid"
      onClick={async () => {
        await createClient().auth.signOut();
        // Also throws away the photos this browser had saved.
        await fetch("/student/logout", { method: "POST", redirect: "manual" });
        router.push("/auth/login");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}

export function AdminNav({ role }: { role: string }) {
  const path = usePathname();
  const admin = role === "admin";
  const senior = role === "senior_manager";
  const links = [
    { label: "Overview", href: "/admin" },
    { label: "Supply", href: "/admin/supply" },
    { label: "Expenses", href: "/admin/expenses" },
    ...(admin
      ? [
          { label: "Gallery", href: "/admin/gallery" },
          { label: "Students", href: "/admin/students" },
          { label: "Orders", href: "/admin/orders" },
          { label: "Money", href: "/admin/money" },
          { label: "Team", href: "/admin/team" },
          { label: "Settings", href: "/admin/settings" },
        ]
      : senior
        ? [
            { label: "Students", href: "/admin/students" },
            { label: "Cash", href: "/admin/cash" },
            { label: "Money", href: "/admin/money" },
          ]
        : [
            { label: "Cash", href: "/admin/cash" },
            { label: "Money", href: "/admin/money" },
          ]),
    { label: "Photo", href: "/admin/photo" },
    { label: "Password", href: "/auth/update-password" },
  ];
  // On a phone the links fold into a menu, like the public pages.
  const [open, setOpen] = useState(false);

  // Close after going to a page, or on Escape.
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        className={`rd-hamburger rd-hamburger--collapse rd-admin-burger${open ? " rd-active" : ""}`}
        type="button"
        aria-label="Toggle navigation"
        aria-expanded={open}
        aria-controls="rd-admin-links"
        onClick={() => setOpen((v) => !v)}
      >
        <div className="rd-inner">
          <span className="rd-bar" />
          <span className="rd-bar" />
          <span className="rd-bar" />
        </div>
      </button>
      <nav
        id="rd-admin-links"
        className={`rd-admin-nav${open ? " rd-open" : ""}`}
      >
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
    </>
  );
}
