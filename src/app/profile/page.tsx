"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Glyph, Tick } from "@/components/marks";
import { Shell } from "@/components/shell";
import { useSession, type SessionUser } from "@/components/session";
import { CAMPUSES } from "@/lib/match";
import { makeHandle, roundCoord } from "@/lib/privacy";

type ProfileItem = {
  id: string;
  title: string;
  quantity: string;
  category: string;
  condition: string;
  campus: string;
  glyph: string;
  want: string;
  wantCategory: string;
  status: string;
};

type Partner = {
  id: string;
  name: string;
  university: string;
  verified: boolean;
  swapsCompleted: number;
};

export default function ProfilePage() {
  return (
    <Shell>
      <Profile />
    </Shell>
  );
}

function Profile() {
  const { user, loading, signOut, refresh } = useSession();
  const router = useRouter();
  const [items, setItems] = useState<ProfileItem[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [counts, setCounts] = useState({ sent: 0, received: 0, done: 0 });
  const [form, setForm] = useState({ name: "", bio: "", university: "", level: "" });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [privacy, setPrivacy] = useState({ anonymous: false, nickname: "", hall: "" });
  const [privSaved, setPrivSaved] = useState(false);
  const [locBusy, setLocBusy] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch("/api/profile", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject())
      )
      .then((j) => {
        const p = j.profile;
        if (!p) return;
        setItems(p.items ?? []);
        setPartners(p.partners ?? []);
        setCounts({ sent: p.sent ?? 0, received: p.received ?? 0, done: p.done ?? 0 });
        setForm({
          name: p.user?.name ?? "",
          bio: p.user?.bio ?? "",
          university: p.user?.university ?? "",
          level: p.user?.level ?? "",
        });
        setPrivacy({
          anonymous: p.user?.anonymous ?? false,
          nickname: p.user?.nickname ?? "",
          hall: p.user?.hall ?? "",
        });
      })
      .catch(() => setError("Could not load your profile."));
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace("/signin");
  }, [loading, user, router]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Could not save");
      setSaved(true);
      await refresh();
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    }
  }

  async function patchProfile(body: Record<string, unknown>) {
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      throw new Error(j.error ?? "Could not save");
    }
    await refresh();
    load();
  }

  async function savePrivacy(e: React.FormEvent) {
    e.preventDefault();
    setLocError(null);
    setPrivSaved(false);
    try {
      await patchProfile({
        anonymous: privacy.anonymous,
        nickname: privacy.nickname,
        hall: privacy.hall,
      });
      setPrivSaved(true);
      setTimeout(() => setPrivSaved(false), 2500);
    } catch (err) {
      setLocError(err instanceof Error ? err.message : "Could not save");
    }
  }

  function shareLocation() {
    setLocError(null);
    if (!window.isSecureContext || !("geolocation" in navigator)) {
      setLocError(
        "This browser cannot share location here (it needs a secure HTTPS page). The Same hall / Same campus bands still work without it.",
      );
      return;
    }
    setLocBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void (async () => {
          try {
            await patchProfile({
              lat: roundCoord(pos.coords.latitude),
              lng: roundCoord(pos.coords.longitude),
            });
          } catch (err) {
            setLocError(err instanceof Error ? err.message : "Could not save your location.");
          } finally {
            setLocBusy(false);
          }
        })();
      },
      () => {
        setLocBusy(false);
        setLocError(
          "Location permission was denied. That is fine — Barter Hall works fully without it.",
        );
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  }

  async function clearLocation() {
    setLocError(null);
    setLocBusy(true);
    try {
      await patchProfile({ lat: null, lng: null });
    } catch (err) {
      setLocError(err instanceof Error ? err.message : "Could not delete your location.");
    } finally {
      setLocBusy(false);
    }
  }

  async function remove(id: string) {
    setItems((xs) => xs.filter((x) => x.id !== id));
    await fetch(`/api/items?id=${id}`, { method: "DELETE" });
  }

  if (loading || !user) {
    return (
      <div className="mx-auto max-w-[1500px] px-6 py-24">
        <p className="num text-[0.7rem] uppercase tracking-[0.18em] text-warm">Loading…</p>
      </div>
    );
  }

  const rating = (user.rating / 100).toFixed(2);

  return (
    <div className="mx-auto max-w-[1500px] px-4 pt-8 sm:px-6">
      {/* ------------------------------------------------------- identity */}
      <div className="border-2 border-ink bg-panel stamp-shadow">
        <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-[auto_1fr_auto] md:items-start md:p-8">
          <div className="flex h-24 w-24 items-center justify-center border-2 border-ink bg-gold">
            <span className="display text-[2.6rem] uppercase">
              {user.name
                .split(" ")
                .map((p) => p[0])
                .slice(0, 2)
                .join("")}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="display text-[clamp(1.8rem,4.5vw,3rem)] uppercase">
                {user.name}
              </h1>
              {user.verified && (
                <span className="num flex items-center gap-1.5 border-2 border-green bg-green px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-[0.12em] text-paper">
                  <Tick className="h-3 w-3" /> ID verified
                </span>
              )}
              {user.anonymous && (
                <span className="num border-2 border-ink bg-gold px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-[0.12em] text-ink">
                  Posting as {user.nickname || "Anonymous trader"}
                </span>
              )}
            </div>
            <p className="num mt-2 text-[0.72rem] uppercase tracking-[0.12em] text-warm">
              {user.email}
            </p>
            <p className="num mt-1 text-[0.72rem] uppercase tracking-[0.12em] text-warm">
              {user.university} · {user.level || "Student"}
            </p>
            <p className="num mt-1 text-[0.72rem] uppercase tracking-[0.12em] text-green">
              Hunting for · {user.wantCategory || "anything on the board"}
            </p>
            <p className="mt-3 max-w-xl text-[0.94rem] text-ink/80">
              {user.bio || "No introduction yet — say where you stay and what you usually trade."}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-x-8 gap-y-4 border-l-0 md:border-l-2 md:border-ink md:pl-8">
            {[
              ["Rating", rating],
              ["Vouches", String(user.vouches).padStart(2, "0")],
              ["Settled", String(user.swapsCompleted).padStart(2, "0")],
              ["On board", String(items.filter((i) => i.status === "active").length).padStart(2, "0")],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="num text-[0.6rem] uppercase tracking-[0.14em] text-warm">{k}</dt>
                <dd className="num text-[1.6rem] leading-none font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t-2 border-ink bg-receipt px-6 py-3">
          <span className="num text-[0.66rem] uppercase tracking-[0.14em] text-warm">
            Slips out <b className="text-ink">{String(counts.sent).padStart(2, "0")}</b>
          </span>
          <span className="num text-[0.66rem] uppercase tracking-[0.14em] text-warm">
            Slips in <b className="text-ink">{String(counts.received).padStart(2, "0")}</b>
          </span>
          <span className="num text-[0.66rem] uppercase tracking-[0.14em] text-warm">
            Settled <b className="text-green">{String(counts.done).padStart(2, "0")}</b>
          </span>
          <button
            onClick={() => void signOut()}
            className="num ml-auto text-[0.66rem] uppercase tracking-[0.14em] text-sienna underline underline-offset-4"
          >
            Sign out
          </button>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-14">
        {/* ------------------------------------------------- my listings */}
        <section>
          <div className="flex items-baseline justify-between gap-4 border-b-2 border-ink pb-2">
            <h2 className="display text-[1.4rem] uppercase">Your entries</h2>
            <Link
              href="/compose"
              className="num text-[0.68rem] uppercase tracking-[0.14em] text-green underline underline-offset-4"
            >
              + New entry
            </Link>
          </div>

          {items.length === 0 ? (
            <div className="mt-5 border-2 border-dashed border-ink/40 p-8 text-center">
              <Glyph name="box" className="mx-auto h-9 w-9 text-warm" />
              <p className="mt-3 text-[0.92rem]">You have nothing listed.</p>
              <Link
                href="/compose"
                className="keyline stamp-shadow-sm mt-4 inline-block bg-green px-5 py-2.5 text-[0.74rem] font-bold uppercase tracking-[0.14em] text-paper"
              >
                Post your first item
              </Link>
            </div>
          ) : (
            <ul className="mt-2">
              {items.map((it) => (
                <li
                  key={it.id}
                  className="flex items-start gap-3 border-b border-ink/25 px-1 py-4 transition-colors hover:bg-panel"
                >
                  <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center border-2 border-ink bg-receipt">
                    <Glyph name={it.glyph} className="h-6 w-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-3">
                      <h3 className="text-[0.98rem] font-semibold">{it.title}</h3>
                      <span className="num text-[0.64rem] text-warm">
                        {it.quantity.toUpperCase()}
                      </span>
                      {it.status !== "active" && (
                        <span className="num bg-warm px-1.5 py-0.5 text-[0.6rem] uppercase tracking-[0.1em] text-paper">
                          Traded
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[0.85rem] text-ink/70">Wants: {it.want}</p>
                    <p className="num mt-1 text-[0.62rem] uppercase tracking-[0.1em] text-warm">
                      {it.category} · {it.condition} · {it.campus}
                    </p>
                  </div>
                  <button
                    onClick={() => void remove(it.id)}
                    className="num shrink-0 self-center border border-ink/35 px-3 py-2 text-[0.66rem] uppercase tracking-[0.12em] text-warm transition-colors hover:border-sienna hover:text-sienna"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ------------------------------------------------------ edits */}
        <aside className="space-y-8">
          <form onSubmit={save} className="border-2 border-ink bg-receipt p-5">
            <h2 className="display border-b border-ink/30 pb-2 text-[1.15rem] uppercase">
              Edit profile
            </h2>
            <div className="mt-4 space-y-4">
              <label className="block">
                <span className="num mb-1.5 block text-[0.62rem] uppercase tracking-[0.14em] text-warm">
                  Name
                </span>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="keyline w-full bg-paper px-3 py-2.5 text-[0.92rem] outline-none focus:border-green"
                />
              </label>
              <label className="block">
                <span className="num mb-1.5 block text-[0.62rem] uppercase tracking-[0.14em] text-warm">
                  Introduction
                </span>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                  placeholder="Which hall, what you usually trade…"
                  className="keyline w-full resize-none bg-paper px-3 py-2.5 text-[0.92rem] outline-none focus:border-green"
                />
              </label>
              <label className="block">
                <span className="num mb-1.5 block text-[0.62rem] uppercase tracking-[0.14em] text-warm">
                  Campus
                </span>
                <select
                  value={form.university}
                  onChange={(e) => setForm((f) => ({ ...f, university: e.target.value }))}
                  className="keyline w-full appearance-none bg-paper px-3 py-2.5 text-[0.92rem] outline-none focus:border-green"
                >
                  {CAMPUSES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="num mb-1.5 block text-[0.62rem] uppercase tracking-[0.14em] text-warm">
                  Level / programme
                </span>
                <input
                  value={form.level}
                  onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
                  placeholder="Level 300 · Chemical Engineering"
                  className="keyline w-full bg-paper px-3 py-2.5 text-[0.92rem] outline-none focus:border-green"
                />
              </label>
            </div>

            {error && (
              <p className="num mt-4 border-l-4 border-sienna bg-sienna/10 px-3 py-2 text-[0.75rem] text-sienna">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="keyline stamp-shadow mt-5 w-full bg-green px-5 py-3 text-[0.76rem] font-bold uppercase tracking-[0.14em] text-paper transition-all hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-none hover:bg-green-light"
            >
              {saved ? "Saved ✓" : "Save changes"}
            </button>
          </form>

          {/* ---------------------------------------------- privacy + location */}
          <form onSubmit={savePrivacy} className="border-2 border-ink bg-receipt p-5">
            <h2 className="display border-b border-ink/30 pb-2 text-[1.15rem] uppercase">
              Privacy &amp; location
            </h2>

            <label className="mt-4 flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={privacy.anonymous}
                onChange={(e) =>
                  setPrivacy((p) => ({ ...p, anonymous: e.target.checked }))
                }
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#0B6E4F]"
              />
              <span>
                <span className="block text-[0.92rem] font-semibold">
                  Post under a nickname
                </span>
                <span className="mt-0.5 block text-[0.8rem] leading-snug text-ink/70">
                  Other students see your nickname, campus and verified badge —
                  not your real name. Your real name is revealed to the other
                  side only once a swap is <b>agreed</b>, never just for sending
                  a request. (Barter Hall admins can still see your identity.)
                </span>
              </span>
            </label>

            <label className="mt-4 block">
              <span className="num mb-1.5 block text-[0.62rem] uppercase tracking-[0.14em] text-warm">
                Nickname
              </span>
              <span className="flex gap-2">
                <input
                  value={privacy.nickname}
                  onChange={(e) =>
                    setPrivacy((p) => ({ ...p, nickname: e.target.value }))
                  }
                  disabled={!privacy.anonymous}
                  placeholder={user.nickname ?? "e.g. Cocoa Owl 23"}
                  maxLength={40}
                  className="keyline min-w-0 flex-1 bg-paper px-3 py-2.5 text-[0.92rem] outline-none focus:border-green disabled:opacity-50"
                />
                <button
                  type="button"
                  disabled={!privacy.anonymous}
                  onClick={() =>
                    setPrivacy((p) => ({ ...p, nickname: makeHandle() }))
                  }
                  className="keyline-thin shrink-0 px-3 text-[0.72rem] font-bold uppercase tracking-[0.12em] transition-colors hover:bg-panel-deep disabled:opacity-50"
                >
                  Suggest
                </button>
              </span>
            </label>

            <label className="mt-4 block">
              <span className="num mb-1.5 block text-[0.62rem] uppercase tracking-[0.14em] text-warm">
                Hall / hostel (optional)
              </span>
              <input
                value={privacy.hall}
                onChange={(e) =>
                  setPrivacy((p) => ({ ...p, hall: e.target.value }))
                }
                placeholder="e.g. Unity Hall"
                maxLength={60}
                className="keyline w-full bg-paper px-3 py-2.5 text-[0.92rem] outline-none focus:border-green"
              />
              <span className="mt-1 block text-[0.74rem] leading-snug text-warm">
                Students at your campus only ever see the broad band “Same
                hall” — never your exact address.
              </span>
            </label>

            <button
              type="submit"
              className="keyline stamp-shadow mt-5 w-full bg-green px-5 py-3 text-[0.76rem] font-bold uppercase tracking-[0.14em] text-paper transition-all hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-none hover:bg-green-light"
            >
              {privSaved ? "Saved ✓" : "Save privacy settings"}
            </button>
          </form>

          <div className="border-2 border-ink bg-panel p-5">
            <h2 className="display border-b border-ink/30 pb-2 text-[1.15rem] uppercase">
              Approximate location
            </h2>
            <p className="mt-3 text-[0.84rem] leading-snug text-ink/75">
              {user.lat != null && user.lng != null
                ? "Shared. Your coordinates are rounded to about 1 km before saving, and other students only ever see a broad band such as “Within 2 km” — never your exact position."
                : "Not shared. If you turn this on, other students see only a broad distance band (“Same campus”, “Within 5 km”…) relative to them. The app works fully without it."}
            </p>
            <p className="num mt-2 text-[0.68rem] leading-relaxed text-warm">
              Consent: sharing is optional, coordinates are stored rounded,
              and you can delete them below at any time — in line with
              Ghana’s Data Protection Act, 2012 (Act 843). Read our{" "}<Link href="/privacy" className="font-semibold text-green underline underline-offset-4">Privacy Policy</Link>{" "}and{" "}<Link href="/terms" className="font-semibold text-green underline underline-offset-4">Terms of Service</Link>.
            </p>

            {locError && (
              <p className="num mt-4 border-l-4 border-sienna bg-sienna/10 px-3 py-2 text-[0.75rem] text-sienna">
                {locError}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={shareLocation}
                disabled={locBusy}
                className="keyline stamp-shadow-sm bg-green px-4 py-2.5 text-[0.74rem] font-bold uppercase tracking-[0.14em] text-paper transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none hover:bg-green-dark disabled:opacity-60"
              >
                {locBusy
                  ? "Locating…"
                  : user.lat != null
                    ? "Update location"
                    : "Share approximate location"}
              </button>
              {user.lat != null && (
                <button
                  type="button"
                  onClick={() => void clearLocation()}
                  disabled={locBusy}
                  className="keyline-thin px-4 py-2.5 text-[0.74rem] font-bold uppercase tracking-[0.14em] text-sienna transition-colors hover:bg-sienna hover:text-paper disabled:opacity-60"
                >
                  Delete location
                </button>
              )}
            </div>
          </div>

          <div className="border-2 border-ink bg-panel p-5">
            <h2 className="display border-b border-ink/30 pb-2 text-[1.15rem] uppercase">
              Vouched by
            </h2>
            {partners.length === 0 ? (
              <p className="mt-3 text-[0.86rem] text-warm">
                Settle a swap and your trading partners will appear here.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {partners.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 border-b border-ink/20 pb-3 last:border-0">
                    <span className="flex h-9 w-9 items-center justify-center border-2 border-ink bg-receipt">
                      <span className="num text-[0.7rem] font-bold">
                        {p.name
                          .split(" ")
                          .map((x) => x[0])
                          .slice(0, 2)
                          .join("")}
                      </span>
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-[0.9rem] font-medium">
                        <span className="truncate">{p.name}</span>
                        {p.verified && <Tick className="h-3 w-3 text-green" />}
                      </span>
                      <span className="num block truncate text-[0.64rem] uppercase tracking-[0.1em] text-warm">
                        {p.university} · {p.swapsCompleted} settled
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
