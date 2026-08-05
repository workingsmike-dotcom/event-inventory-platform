import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[var(--border)] bg-[var(--footer-bg)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-[family-name:var(--font-display)] text-lg text-[var(--foreground)]">
            EventShare
          </p>
          <p className="mt-1 max-w-sm text-sm text-[var(--muted-foreground)]">
            Peer-to-peer event inventory — rent or buy plates, chargers, chafing
            dishes, and more from neighbors.
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-[var(--muted-foreground)]">
          <Link href="/browse" className="hover:text-[var(--foreground)]">
            Browse
          </Link>
          <Link href="/terms" className="hover:text-[var(--foreground)]">
            Terms
          </Link>
          <Link href="/account/payouts" className="hover:text-[var(--foreground)]">
            Payouts
          </Link>
        </div>
      </div>
    </footer>
  );
}
