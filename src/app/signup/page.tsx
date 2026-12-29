"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Mark } from "@/components/marks";
import { CAMPUSES, CATEGORIES } from "@/lib/match";

const LEVELS = [
  "Level 100",
  "Level 200",
  "Level 300",
  "Level 400",
  "Postgraduate",
  "Distance / Evening",
];

export default function SignUpPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    university: CAMPUSES[0],
    level: LEVELS[0],
    password: "",
    want: CATEGORIES[0],
  });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "signup", ...form }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not create the account");
      if (json.notice) setNotice(json.notice);
      router.push("/board");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the account");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-[1500px] grid-cols-1 lg:grid-cols-2">
      {/* -------------------------------------------------- left: the pitch */}
      <section className="relative hidden overflow-hidden border-r-2 border-ink lg:block">
        <img
          src="images/signboard.jpg"
          alt="Hand-painted Ghanaian trade signboard"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-green-dark/80 mix-blend-multiply" />
        <div className="absolute inset-0 flex flex-col justify-between p-10 text-paper">
          <Mark className="h-12 w-12" />
          <div>
            <p className="num text-[0.66rem] uppercase tracking-[0.18em] text-gold">
              Enrollment · {new Date().getFullYear()} Academic Year
            </p>
            <h1 className="display mt-4 text-[clamp(2rem,3.6vw,3.4rem)] uppercase">
              One account.
              <br />
              Every Hall.
              <br />
              <span className="text-gold">Zero cedis.</span>
            </h1>
            <ul className="mt-7 space-y-2.5 text-[0.9rem] text-paper/85">
              <li className="flex gap-3">
                <span className="num text-gold">01</span> Post An Item In Under A Minute
              </li>
              <li className="flex gap-3">
                <span className="num text-gold">02</span> See Match Scores Before You Message
              </li>
              <li className="flex gap-3">
                <span className="num text-gold">03</span> Settle on Campus, Both Sides Vouch
              </li>
            </ul>
          </div>
          <p className="num text-[0.64rem] uppercase tracking-[0.16em] text-paper/60">
          </p>
        </div>
      </section>

      {/* ---------------------------------------------------- right: the form */}
      <section className="flex items-center px-4 py-12 sm:px-10">
        <form onSubmit={submit} className="w-full max-w-lg">
          <p className="num text-[0.66rem] uppercase tracking-[0.18em] text-green">
            New To The Ledger
          </p>
          <h2 className="display mt-2 text-[clamp(2.2rem,6vw,3.4rem)] uppercase">
            Open An Account
          </h2>
          <p className="mt-3 text-[0.92rem] text-ink/75">
            Use The E-mail Your School Gave You. Your Campus Decides Whose Board You
            Read First.
          </p>

          <div className="mt-8 space-y-5">
            <Field label="Full name">
              <input
  required
  value={form.name}
  onChange={set("name")}
  placeholder="Ama Serwaa"
  className="w-full bg-receipt px-4 py-3 text-[0.95rem] outline-none"
  maxLength={60}
  pattern="\p{L}[\p{L}\p{M}'’ .\-]{1,59}"
  title="Letters, spaces, apostrophes and hyphens only"
/>
              
            </Field>

            <Field label="School e-mail">
              <input
                required
                type="email"
                value={form.email}
                onChange={set("email")}
                placeholder="ama.serwaa@st.knust.edu.gh"
                className="w-full bg-receipt px-4 py-3 text-[0.95rem] outline-none"
              />
            </Field>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Campus">
                <select
                  value={form.university}
                  onChange={set("university")}
                  className="w-full appearance-none bg-receipt px-4 py-3 text-[0.95rem] outline-none"
                >
                  {CAMPUSES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Level">
                <select
                  value={form.level}
                  onChange={set("level")}
                  className="w-full appearance-none bg-receipt px-4 py-3 text-[0.95rem] outline-none"
                >
                  {LEVELS.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Usually looking for">
              <select
                value={form.want}
                onChange={set("want")}
                className="w-full appearance-none bg-receipt px-4 py-3 text-[0.95rem] outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>

            <Field label="Password (6+ characters)">
              <input
                required
                type="password"
                minLength={6}
                value={form.password}
                onChange={set("password")}
                placeholder="••••••••"
                className="w-full bg-receipt px-4 py-3 text-[0.95rem] outline-none"
              />
            </Field>
          </div>

          {error && (
            <p className="num mt-5 border-l-4 border-sienna bg-sienna/10 px-3 py-2 text-[0.78rem] text-sienna">
              {error}
            </p>
          )}
          {notice && (
            <p className="num mt-5 border-l-4 border-green bg-green/10 px-3 py-2 text-[0.78rem] text-green-dark">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="keyline stamp-shadow mt-7 w-full bg-green px-6 py-4 text-[0.82rem] font-bold uppercase tracking-[0.16em] text-paper transition-all hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-none hover:bg-green-light disabled:opacity-60"
          >
            {busy ? "Opening…" : "Open my ledger"}
          </button>

          <p className="num mt-4 text-[0.7rem] leading-relaxed text-warm">
            By opening a ledger you agree to our{" "}
            <Link href="/privacy" className="font-semibold text-green underline underline-offset-4">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link href="/terms" className="font-semibold text-green underline underline-offset-4">
              Terms of Service
            </Link>
            .
          </p>

          <p className="mt-6 text-[0.86rem] text-ink/75">
            Already trading?{" "}
            <Link href="/signin" className="font-semibold text-green underline underline-offset-4">
              SIGN IN
            </Link>
          </p>
        </form>
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="num mb-1.5 block text-[0.64rem] uppercase tracking-[0.16em] text-warm">
        {label}
      </span>
      <span className="keyline block focus-within:border-green">{children}</span>
    </label>
  );
}
