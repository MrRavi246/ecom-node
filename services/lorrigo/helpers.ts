import { createHmac, timingSafeEqual } from "node:crypto";
import type { orders_status } from "../../generated/prisma/client";

const STATUS_MAP: Record<string, orders_status> = {
  CREATED: "Packed",
  MANIFESTED: "Packed",
  BOOKED: "Packed",
  NEW: "Packed",
  READY_TO_SHIP: "Packed",
  PICKED_UP: "In_Transit",
  "PICKED UP": "In_Transit",
  IN_TRANSIT: "In_Transit",
  "IN TRANSIT": "In_Transit",
  SHIPPED: "In_Transit",
  OUT_FOR_DELIVERY: "Out_for_Delivery",
  "OUT FOR DELIVERY": "Out_for_Delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  CANCELED: "Cancelled",
  RTO: "Cancelled",
  RTO_INITIATED: "Cancelled",
  RTO_DELIVERED: "Cancelled",
  RETURNED: "Cancelled",
  FAILED: "Cancelled",
};

export function normalizeLorrigoStatus(
  lorrigoStatus: string | null | undefined,
): orders_status | null {
  if (!lorrigoStatus) {
    return null;
  }
  const key = lorrigoStatus.trim().toUpperCase();
  return STATUS_MAP[key] ?? null;
}

export function resolveShippingPhone(
  candidates: Array<string | null | undefined>,
): string {
  for (const cand of candidates) {
    if (!cand) continue;
    let clean = cand.replace(/[^0-9]/g, "");
    if (clean.length > 10) {
      clean = clean.slice(-10);
    }
    if (clean.length === 10 && !/^([0-9])\1{9}$/.test(clean)) {
      return clean;
    }
  }
  return "";
}

export function verifyLorrigoWebhookSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  secret: string | null | undefined,
): boolean {
  if (!secret || !signatureHeader) {
    return false;
  }
  const provided = Buffer.from(signatureHeader, "utf8");
  const expectedHmac = Buffer.from(
    createHmac("sha256", secret).update(rawBody, "utf8").digest("hex"),
    "utf8",
  );
  if (provided.length === expectedHmac.length && timingSafeEqual(provided, expectedHmac)) {
    return true;
  }
  const expectedRaw = Buffer.from(secret, "utf8");
  if (provided.length === expectedRaw.length && timingSafeEqual(provided, expectedRaw)) {
    return true;
  }
  return false;
}
