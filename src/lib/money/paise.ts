export function parseRupeesToPaise(raw: string): number {
  const trimmed = raw.trim().replace(/,/g, "");
  const match = trimmed.match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) {
    throw new Error("Amount must be rupees, like 25000 or 25000.50");
  }
  const whole = BigInt(match[1] ?? "0");
  const fraction = (match[2] ?? "00").padEnd(2, "0");
  return Number(whole * BigInt(100) + BigInt(fraction));
}

export function paiseToRupeesInput(paise: number): string {
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(paise);
  const whole = Math.floor(abs / 100);
  const fraction = abs % 100;
  if (fraction === 0) {
    return `${sign}${whole}`;
  }
  return `${sign}${whole}.${String(fraction).padStart(2, "0")}`;
}

export function formatPaise(
  paise: number,
  currency: string,
  locale: string,
): string {
  return new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(paise / 100);
}

export function scalePaise(
  paise: number,
  numerator: number,
  denominator: number,
  options: { cap?: boolean } = {},
): number {
  if (denominator <= 0) {
    return paise;
  }
  const used =
    options.cap === false ? numerator : Math.min(numerator, denominator);
  if (used <= 0) {
    return 0;
  }
  return Number((BigInt(paise) * BigInt(used)) / BigInt(denominator));
}

export function applyBps(paise: number, bps: number): number {
  if (bps <= 0 || paise <= 0) {
    return 0;
  }
  return Number((BigInt(paise) * BigInt(bps)) / BigInt(10_000));
}
