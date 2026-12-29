"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Tick, Wordmark } from "@/components/marks";
import { useSession } from "@/components/session";

type NavItem = { href: string; label: string; n: string; adminOnly?: boolean };

const NAV: NavItem[] = [
  { href: "/board", label: "Board", n: "01" },
  { href: "/compose", label: "Post item", n: "02" },
  { href: "/offers", label: "Swaps", n: "03" },
  { href: "/profile", label: "Profile", n: "04" },
  { href: "/admin", label: "Admin", n: "05", adminOnly: true },
];

export function Shell({ children }: { children: ReactNode }) {
  const { user, loading, signOut, supabase, isAdmin } = useSession();
  const pathname = usePathname();
  const [pending, setPending] = useState(0);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    const load = () =>
      fetch("/api/offers", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : { offers: [] }))
        .then((j) => {
          if (!alive) return;
          const open = (j.offers ?? []).filter(
            (o: { status: string }) => o.status === "proposed" || o.status === "agreed",
          );
          setPending(open.length);
        })
        .catch(() => undefined);
    load();
    const t = setInterval(load, 20000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [user, pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 border-b-2 border-ink bg-paper/95 backdrop-blur-[2px]">
        <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-4 px-4 sm:px-6">
          <Link href={user ? "/board" : "/"} className="shrink-0">
            <Wordmark />
          </Link>

          <nav className="ml-auto hidden items-center gap-1 md:flex">
            {NAV.filter((n) => !n.adminOnly || isAdmin).map((n) => {
              const active = pathname.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`group flex items-baseline gap-1.5 px-3 py-2 text-[0.8rem] font-medium uppercase tracking-[0.14em] transition-colors ${
                    active
                      ? "bg-green text-paper"
                      : "text-ink hover:bg-panel-deep"
                  }`}
                >
                  <span
                    className={`num text-[0.6rem] ${active ? "text-gold" : "text-warm"}`}
                  >
                    {n.n}
                  </span>
                  {n.label}
                  {n.href === "/offers" && pending > 0 && (
                    <span className="num ml-1 bg-gold px-1.5 py-0.5 text-[0.62rem] text-ink">
                      {pending}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-3 md:ml-3">
            {loading ? (
              <span className="num text-xs text-warm">…</span>
            ) : user ? (
              <>
                <span className="hidden text-right leading-tight sm:block">
                  <span className="flex items-center justify-end gap-1 text-[0.8rem] font-semibold">
                    {user.name.split(" ")[0]}
                    {user.verified && (
                      <span className="text-green" title="Student ID verified">
                        <Tick />
                      </span>
                    )}
                  </span>
                  <span className="num block text-[0.62rem] text-warm">
                    {user.university}
                  </span>
                </span>
                <button
                  onClick={() => void signOut()}
                  className="keyline-thin px-3 py-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-sienna hover:text-paper"
                >
                  Out
                </button>
              </>
            ) : (
              <Link
                href="/signin"
                className="keyline-thin bg-green px-4 py-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-paper transition-colors hover:bg-green-dark"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>

        {/* mobile nav strip */}
        <div className="flex overflow-x-auto border-t border-ink/20 md:hidden">
          {NAV.filter((n) => !n.adminOnly || isAdmin).map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`flex-1 whitespace-nowrap px-3 py-2 text-center text-[0.68rem] font-semibold uppercase tracking-[0.12em] ${
                pathname.startsWith(n.href) ? "bg-green text-paper" : "text-ink"
              }`}
            >
              {n.label}
              {n.href === "/offers" && pending > 0 ? ` (${pending})` : ""}
            </Link>
          ))}
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {/* thermal receipt strip */}
      <footer className="mt-16 border-t-2 border-dashed border-ink/50 bg-receipt">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3 text-[0.7rem] text-warm sm:px-6">
          <span className="num uppercase tracking-[0.18em] text-ink">
            Barter Hall · Campus Exchange Ledger
          </span>
          <span className="num">
            OPEN SWAPS <b className="text-ink">{String(pending).padStart(2, "0")}</b>
          </span>
          <span className="num">
            SESSION{" "}
            <b className="text-green">{user ? "ACTIVE" : loading ? "…" : "GUEST"}</b>
          </span>
          <span className="num hidden sm:inline">
            AUTH <b className="text-ink">{supabase ? "SUPABASE" : "LOCAL"}</b>
          </span>
          <Link href="/terms" className="num underline underline-offset-4 transition-colors hover:text-green">TERMS OF SERVICE</Link><Link href="/privacy" className="num ml-auto underline underline-offset-4 transition-colors hover:text-green">PRIVACY POLICY</Link><span className="num ml-2">EST. ACCRA · GH</span>
        </div>
      </footer>
    </div>
  );
}
