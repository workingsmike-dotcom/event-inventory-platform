export function formatCents(cents: number | null | undefined): string {
  if (cents == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export function dollarsToCents(value: string | number): number {
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (Number.isNaN(n) || n < 0) return 0;
  return Math.round(n * 100);
}

export function centsToDollarsInput(cents: number | null | undefined): string {
  if (cents == null) return "";
  return (cents / 100).toFixed(2);
}

export function inclusiveDays(start: string | Date, end: string | Date): number {
  const s = typeof start === "string" ? new Date(start + "T00:00:00") : start;
  const e = typeof end === "string" ? new Date(end + "T00:00:00") : end;
  const ms = e.getTime() - s.getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24)) + 1;
}

export function datesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}
