import Link from "next/link";

export function GuestButton() {
  return (
    <Link
      href="/signin"
      className="keyline bg-paper px-7 py-3.5 text-[0.82rem] font-bold uppercase tracking-[0.16em] transition-colors hover:bg-gold"
    >
      Sign In
    </Link>
  );
}