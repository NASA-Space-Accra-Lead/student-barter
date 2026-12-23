"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { GuestButton } from "@/components/guest-button";
import { Mark } from "@/components/marks";
import { useSession } from "@/components/session";

export default function SignInPage() {
  const router = useRouter();
  const { supabase } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "signin", email, password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not sign in");
      router.push("/board");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-[1500px] grid-cols-1 lg:grid-cols-2">
      <section className="flex items-center px-4 py-12 sm:px-10">
        <form onSubmit={submit} className="w-full max-w-md">
          <p className="num text-[0.66rem] uppercase tracking-[0.18em] text-green">
            Returning trader
          </p>
          <h1 className="display mt-2 text-[clamp(2.2rem,6vw,3.4rem)] uppercase">
            Sign in
          </h1>
          <p className="mt-3 text-[0.92rem] text-ink/75">
            Your ledger is where you left it — open swaps, messages and vouches intact.
          </p>

          <div className="mt-8 space-y-5">
            <label className="block">
              <span className="num mb-1.5 block text-[0.64rem] uppercase tracking-[0.16em] text-warm">
                School e-mail
              </span>
              <span className="keyline block focus-within:border-green">
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@st.knust.edu.gh"
                  className="w-full bg-receipt px-4 py-3 text-[0.95rem] outline-none"
                />
              </span>
            </label>
            <label className="block">
              <span className="num mb-1.5 block text-[0.64rem] uppercase tracking-[0.16em] text-warm">
                Password
              </span>
              <span className="keyline block focus-within:border-green">
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-receipt px-4 py-3 text-[0.95rem] outline-none"
                />
              </span>
            </label>
          </div>

          {error && (
            <p className="num mt-5 border-l-4 border-sienna bg-sienna/10 px-3 py-2 text-[0.78rem] text-sienna">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="keyline stamp-shadow mt-7 w-full bg-green px-6 py-4 text-[0.82rem] font-bold uppercase tracking-[0.16em] text-paper transition-all hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-none hover:bg-green-light disabled:opacity-60"
          >
            {busy ? "Checking…" : "Enter the ledger"}
          </button>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-[0.86rem] text-ink/75">
              No account?{" "}
              <Link href="/signup" className="font-semibold text-green underline underline-offset-4">
                Sign up
              </Link>
            </p>
            <GuestButton />
          </div>

          <p className="num mt-8 border-t border-ink/25 pt-4 text-[0.64rem] uppercase tracking-[0.14em] text-warm">
            Identity provider: {supabase ? "Supabase Auth" : "Local credentials"} ·
            Demo account ama.serwaa@st.knust.edu.gh / gari2026
          </p>
        </form>
      </section>

      <section className="relative hidden overflow-hidden border-l-2 border-ink lg:block">
        <img
          src="images/kente-weave.jpg"
          alt="Close-up of handwoven strip cloth in green, gold and cream"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-ink/35" />
        <div className="absolute inset-0 flex flex-col justify-end p-10 text-paper">
          <Mark className="h-12 w-12" />
          <blockquote className="display mt-6 text-[clamp(1.7rem,3vw,2.8rem)] uppercase">
            Barter is older than the cedi.
            <br />
            <span className="text-gold">We just ruled it up.</span>
          </blockquote>
          <p className="num mt-4 text-[0.66rem] uppercase tracking-[0.16em] text-paper/70">
            0 cedis · 0 listing fees · 0 middlemen
          </p>
        </div>
      </section>
    </div>
  );
}
