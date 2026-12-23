"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function GuestButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enter() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "guest" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not enter");
      router.push("/board");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not enter");
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        onClick={() => void enter()}
        disabled={busy}
        className="keyline bg-paper px-7 py-3.5 text-[0.82rem] font-bold uppercase tracking-[0.16em] transition-colors hover:bg-gold disabled:opacity-60"
      >
        {busy ? "Entering…" : "Enter as guest"}
      </button>
      {error && <span className="num mt-1 text-[0.65rem] text-sienna">{error}</span>}
    </span>
  );
}
