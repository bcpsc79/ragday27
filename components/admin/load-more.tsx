"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

/**
 * Sits under the list. When it scrolls into view it asks the server for
 * another page, by raising `limit` in the address. Nothing loads before that.
 */
export function LoadMore({ next }: { next: number }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const mark = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = mark.current;
    if (!el || pending) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        const query = new URLSearchParams(params);
        query.set("limit", String(next));
        start(() => router.replace(`${path}?${query}`, { scroll: false }));
      },
      { rootMargin: "400px" },
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, [next, params, path, pending, router]);

  return (
    <div ref={mark} className="rd-admin-more" role="status">
      {pending ? "Loading more" : ""}
    </div>
  );
}
