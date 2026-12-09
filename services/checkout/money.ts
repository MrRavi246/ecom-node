export function toPaise(value: string | number | { toString(): string }): number {
  const text = String(value).trim();
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) {
    throw new Error("Invalid monetary value");
  }

  const rupees = Number(match[2]);
  const paise = Number((match[3] ?? "").padEnd(2, "0"));
  const result = rupees * 100 + paise;
  if (!Number.isSafeInteger(result)) {
    throw new Error("Monetary value exceeds the supported range");
  }
  return match[1] === "-" ? -result : result;
}

export function fromPaise(paise: number): string {
  if (!Number.isSafeInteger(paise)) {
    throw new Error("Invalid monetary value");
  }
  const sign = paise < 0 ? "-" : "";
  const absolute = Math.abs(paise);
  return `${sign}${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, "0")}`;
}

export function formatRupees(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}
