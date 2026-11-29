import { ReactNode } from "react";
import { Header } from "@/components/home/header";
import "@/components/home/home.css";
import "@/components/acorn/acorn.css";
import "@/components/admin/admin.css";

export function AuthShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rd-page rd-redesign rd-default">
      <Header alwaysShowLogo />
      <div className="rd-main-content-wrapper">
        <main className="rd-grid-container">
          <div className="rd-auth rd-admin-main">
            <h1>{title}</h1>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
