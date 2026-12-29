import Link from "next/link";
import { GuestButton } from "@/components/guest-button";
import { Glyph, Mark, Tick } from "@/components/marks";
import { getSession } from "@/lib/auth";
import { getBoard, getStats } from "@/lib/store";

const STEPS = [
  {
    n: "01",
    t: "Post What You Have",
    d: "One line for the item, one line for what you want back. Items like Gari, Omo, Laptop, a Type-C Charger, Last Semester's Notes(anything your roommate would accept).",
    
  },
  {
    n: "02",
    t: "Read The Match Score",
    d: "Pick an item from your side of the ledger. The board ranks every other student's offer against it",
    
  },
  {
    n: "03",
    t: "Propose, Agree, Settle",
    d: "Send the Swap, Agree on a meeting point e.g Unity Hall lobby, Front of Balme Library. Mark it completed and both profiles automatically gain a vouch.",
    
  },
];

export default async function LandingPage() {
  const [session, stats] = await Promise.all([getSession(), getStats()]);
  const { others } = await getBoard("", {});
  const preview = others.slice(0, 6);

  return (
    <div>
      {/* ============================================================ HERO */}
      <section className="relative border-b-2 border-ink">
        <div
          className="absolute inset-0 opacity-[0.55]"
          style={{
            backgroundImage: "url(images/ledger-paper.jpg)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-paper via-paper/85 to-paper/20"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-[1500px] grid-cols-1 gap-8 px-4 pt-10 pb-0 sm:px-6 lg:grid-cols-12 lg:pt-16">
          <div className="lg:col-span-7 lg:pb-24">
            <p className="caps rule-in num text-[0.68rem] text-green" style={{ animationDelay: "40ms" }}>
              Campus exchange ledger · Ghana
            </p>

            <h1
              className="display mt-5 text-[clamp(2.7rem,8.5vw,6.4rem)] uppercase rule-in"
              style={{ animationDelay: "110ms" }}
            >
              Soap for gari.
              <br />
              Notes for data.
              <br />
              <span className="text-green">No cash needed.</span>
            </h1>

            <p
              className="mt-6 max-w-xl text-[1.02rem] leading-relaxed text-ink/85 rule-in"
              style={{ animationDelay: "200ms" }}
            >
              Students at KNUST, Legon and Cape Coast already swap things between
              themselves — in the hall, after lectures, at the gate. Barter Hall puts
              that trade on a ruled ledger so both sides can see the deal before they
              meet.
            </p>

            <div
              className="mt-8 flex flex-wrap items-center gap-4 rule-in"
              style={{ animationDelay: "280ms" }}
            >
              <Link
                href={session ? "/board" : "/signup"}
                className="keyline stamp-shadow bg-green px-7 py-3.5 text-[0.82rem] font-bold uppercase tracking-[0.16em] text-paper transition-all hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-none hover:bg-green-light"
              >
                {session ? "Open the board" : "Open an account"}
              </Link>
              {session ? (
                <Link
                  href="/board"
                  className="keyline bg-paper px-7 py-3.5 text-[0.82rem] font-bold uppercase tracking-[0.16em] transition-colors hover:bg-gold"
                >
                  Continue as {session.name.split(" ")[0]}
                </Link>
              ) : (
                <GuestButton />
              )}
            </div>

            {!session && (
              <p
                className="num mt-4 text-[0.7rem] leading-relaxed text-warm rule-in"
                style={{ animationDelay: "320ms" }}
              >
                New to the ledger? Opening an account means you agree to
                our{" "}
                <Link
                  href="/terms"
                  className="font-semibold text-green underline underline-offset-4"
                >
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link
                  href="/privacy"
                  className="font-semibold text-green underline underline-offset-4"
                >
                  Privacy Policy
                </Link>{" "}
                — read them first.
              </p>
            )}

            <ul
              className="mt-9 flex flex-wrap gap-x-7 gap-y-2 rule-in"
              style={{ animationDelay: "360ms" }}
            >
              {[
                `${stats.barterers} students`,
                `${stats.onBoard} items listed`,
                `${stats.campuses} campuses`,
                `${stats.completed} swaps settled`,
              ].map((s) => (
                <li key={s} className="num flex items-baseline gap-2 text-[0.74rem] text-warm">
                  <span className="inline-block h-1.5 w-1.5 bg-gold" />
                  {s.toUpperCase()}
                </li>
              ))}
            </ul>
          </div>

          {/* flat-lay, bleeding right */}
          <div className="relative lg:col-span-5">
            <div className="relative h-[260px] overflow-hidden border-2 border-ink sm:h-[340px] lg:h-full lg:min-h-[440px]">
              <img
                src="images/barter-flatlay.jpg"
                alt="Overhead flat-lay of goods students trade: soap, gari, a malt tin, a notebook and coins"
                className="h-full w-full object-cover"
                style={{ objectPosition: "62% 50%" }}
              />
              <div className="absolute inset-0 bg-green/10 mix-blend-multiply" />
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink/70 to-transparent" />
              <p className="num absolute bottom-3 left-4 right-4 text-[0.66rem] uppercase tracking-[0.16em] text-paper">
                Plate I — a week's trade, one desk
              </p>
            </div>

            {/* overlapping rate card */}
            <div className="absolute -bottom-6 -left-4 hidden w-[210px] rotate-[-1.6deg] border-2 border-ink bg-gold p-4 stamp-shadow lg:block">
              <p className="caps num text-[0.6rem] text-ink/70">Settled this week</p>
              <p className="num mt-1 text-[2.6rem] leading-none font-bold">
                {String(stats.completed + stats.proposed).padStart(2, "0")}
              </p>
              <div className="mt-3 h-px bg-ink/40" />
              <p className="mt-2 text-[0.72rem] leading-snug">
                Every swap is logged, both sides vouch, nobody pays a cedi.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================== HOW IT WORKS */}
      <section className="mx-auto max-w-[1500px] px-4 pt-16 sm:px-6">
        <div className="flex items-baseline justify-between gap-4 border-b-2 border-ink pb-3">
          <h2 className="display text-[clamp(1.6rem,3.6vw,2.6rem)] uppercase">
            Ruling the line
          </h2>
          <span className="num text-[0.68rem] text-warm">SECTIONS 01 — 03</span>
        </div>

        <ol>
          {STEPS.map((s, i) => (
            <li
              key={s.n}
              className="group grid grid-cols-1 gap-x-8 gap-y-2 rule-b py-7 transition-colors hover:bg-panel/70 md:grid-cols-12"
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <span className="num text-[0.7rem] text-green md:col-span-1">{s.n}</span>
              <h3 className="display text-[1.5rem] leading-tight md:col-span-4">{s.t}</h3>
              <p className="text-[0.95rem] leading-relaxed text-ink/80 md:col-span-5">
                {s.d}
              </p>
              <span className="num self-start text-[0.66rem] text-warm md:col-span-2 md:text-right">
               
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* ==================================================== LIVE PREVIEW */}
      <section className="mx-auto max-w-[1500px] px-4 pt-16 sm:px-6">
        <div className="flex items-baseline justify-between gap-4 border-b-2 border-ink pb-3">
          <h2 className="display text-[clamp(1.6rem,3.6vw,2.6rem)] uppercase">
            On the board now
          </h2>
          <span className="num text-[0.68rem] text-warm">READ-ONLY · GUEST VIEW</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {preview.map((it) => (
            <article
              key={it.id}
              className="group flex items-start gap-4 border-b border-ink/25 px-1 py-5 transition-colors hover:bg-green hover:text-paper md:[&:nth-child(odd)]:border-l md:[&:nth-child(odd)]:border-ink/25 md:[&:nth-child(odd)]:pl-6"
            >
              <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center border-2 border-ink bg-panel text-ink transition-colors group-hover:bg-gold">
                <Glyph name={it.glyph} className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <h3 className="truncate text-[1.02rem] font-semibold">{it.title}</h3>
                  <span className="num text-[0.7rem] text-warm group-hover:text-paper/80">
                    {it.quantity.toUpperCase()}
                  </span>
                </div>
                <p className="mt-1 text-[0.86rem] text-ink/75 group-hover:text-paper/85">
                  <span className="font-medium">Wants:</span> {it.want}
                </p>
                <p className="num mt-1.5 text-[0.66rem] text-warm group-hover:text-paper/75">
                  {it.owner.name.toUpperCase()} · {it.campus.toUpperCase()}
                </p>
              </div>
              <span className="num hidden shrink-0 text-[0.66rem] text-warm group-hover:text-paper/75 sm:block">
                {it.category.slice(0, 4).toUpperCase()}.
              </span>
            </article>
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <Link
            href={session ? "/board" : "/signup"}
            className="keyline stamp-shadow bg-paper px-6 py-3 text-[0.78rem] font-bold uppercase tracking-[0.16em] transition-all hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-none hover:bg-gold"
          >
            {session ? "Trade on it →" : "Join to trade →"}
          </Link>
        </div>
      </section>

      {/* ================================================= SIGNBOARD BAND */}
      <section className="mt-20 border-y-2 border-ink">
        <div className="mx-auto grid max-w-[1500px] grid-cols-1 lg:grid-cols-2">
          <div className="relative min-h-[260px] overflow-hidden lg:min-h-[400px]">
            <img
              src="images/signboard.jpg"
              alt="Hand-painted trade signboard with flat green and gold fields leaning against a wall"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-ink/15" />
          </div>
          <div className="flex flex-col justify-center gap-6 bg-green px-6 py-12 text-paper sm:px-12">
            <Mark className="h-12 w-12" />
            <blockquote className="display text-[clamp(1.5rem,3vw,2.3rem)] leading-[1.08] uppercase">
              “I had soap. He had gari. We both walked away with what we needed.”
            </blockquote>
            <p className="num text-[0.7rem] tracking-[0.16em] text-gold">
              AMA SERWAA · KNUST · UNITY HALL · 9 SWAPS SETTLED
            </p>
            <div className="flex flex-wrap gap-6 border-t border-paper/30 pt-6">
              {[
                { k: "0 cedis", v: "changes hands" },
                { k: "On campus", v: "where you meet" },
                { k: "Both vouch", v: "after settling" },
              ].map((x) => (
                <div key={x.k}>
                  <p className="num text-[1.05rem] font-bold text-gold">{x.k}</p>
                  <p className="text-[0.8rem] text-paper/75">{x.v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================== CAMPUSES */}
      <section className="mx-auto max-w-[1500px] px-4 pt-14 sm:px-6">
        <p className="caps num text-[0.66rem] text-warm">Campuses on the ledger</p>
        <div className="mt-4 grid grid-cols-2 border-t-2 border-ink sm:grid-cols-4">
          {[
            "KNUST · Kumasi",
            "UG · Legon",
            "UCC · Cape Coast",
            "UPSC · Tamale",
            "Ashesi · Berekuso",
            "GIMPA · Accra",
            "UEW · Winneba",
            "Wisconsin · Accra",
          ].map((c) => (
            <div
              key={c}
              className="flex items-center gap-2 border-b border-l border-ink/20 px-3 py-4 text-[0.82rem] font-medium first:border-l-0 sm:[&:nth-child(4n+1)]:border-l-0"
            >
              <span className="h-1.5 w-1.5 shrink-0 bg-green" />
              {c}
            </div>
          ))}
        </div>
      </section>

      {/* ============================================================ CTA */}
      <section className="mx-auto max-w-[1500px] px-4 py-20 sm:px-6">
        <div className="relative border-2 border-ink bg-panel px-6 py-12 text-center stamp-shadow sm:px-12">
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage: "url(images/kente-weave.jpg)",
              backgroundSize: "420px",
              mixBlendMode: "multiply",
            }}
            aria-hidden="true"
          />
          <div className="relative">
            <p className="caps num text-[0.66rem] text-green">
              Free for enrolled students · Verified with a school e-mail
            </p>
            <h2 className="display mx-auto mt-4 max-w-3xl text-[clamp(1.9rem,5vw,3.6rem)] uppercase">
              Put your excess on the ledger.
            </h2>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                href="/signup"
                className="keyline stamp-shadow bg-green px-7 py-3.5 text-[0.8rem] font-bold uppercase tracking-[0.16em] text-paper transition-all hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-none hover:bg-green-light"
              >
                Create account
              </Link>
              <Link
                href="/signin"
                className="keyline bg-paper px-7 py-3.5 text-[0.8rem] font-bold uppercase tracking-[0.16em] transition-colors hover:bg-gold"
              >
                I have one
              </Link>
            </div>
            <p className="num mt-5 text-[0.7rem] text-warm">
              You can read the{" "}
              <Link
                href="/terms"
                className="font-semibold text-green underline underline-offset-4"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                className="font-semibold text-green underline underline-offset-4"
              >
                Privacy Policy
              </Link>{" "}
              before you create an account.
            </p>
            <p className="num mt-7 flex flex-wrap justify-center gap-x-5 gap-y-1 text-[0.66rem] text-warm">
              <span className="flex items-center gap-1.5">
                <Tick className="h-3 w-3 text-green" /> TRUSTED LEDGER
              </span>
              <span className="flex items-center gap-1.5">
                <Tick className="h-3 w-3 text-green" /> ACT 843 COMPLIANT
              </span>
              <span className="flex items-center gap-1.5">
                <Tick className="h-3 w-3 text-green" /> NO LISTING FEES
              </span>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}


