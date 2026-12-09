import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  normalizeLorrigoStatus,
  resolveShippingPhone,
  verifyLorrigoWebhookSignature,
} from "./helpers";

describe("Lorrigo shipment service helpers", () => {
  it("normalizes Lorrigo statuses to Prisma order_status values", () => {
    expect(normalizeLorrigoStatus("CREATED")).toBe("Packed");
    expect(normalizeLorrigoStatus("in_transit")).toBe("In_Transit");
    expect(normalizeLorrigoStatus("OUT FOR DELIVERY")).toBe("Out_for_Delivery");
    expect(normalizeLorrigoStatus("Delivered")).toBe("Delivered");
    expect(normalizeLorrigoStatus("RTO_INITIATED")).toBe("Cancelled");
    expect(normalizeLorrigoStatus("UNKNOWN_STATE")).toBeNull();
  });

  it("extracts valid 10-digit Indian phone numbers and skips repeated digits", () => {
    expect(resolveShippingPhone(["9999999999", "+91 98765-43210"])).toBe("9876543210");
    expect(resolveShippingPhone(["0000000000", "12345"])).toBe("");
  });

  it("verifies Lorrigo webhook HMAC and fails closed on missing secret or bad signature", () => {
    const body = JSON.stringify({ awb: "AWB123", status: "DELIVERED" });
    const secret = "super_secret_lorrigo_key_123456";
    const hmac = createHmac("sha256", secret).update(body, "utf8").digest("hex");

    expect(verifyLorrigoWebhookSignature(body, hmac, secret)).toBe(true);
    expect(verifyLorrigoWebhookSignature(body, secret, secret)).toBe(true);
    expect(verifyLorrigoWebhookSignature(body, "wrong", secret)).toBe(false);
    expect(verifyLorrigoWebhookSignature(body, hmac, "")).toBe(false);
    expect(verifyLorrigoWebhookSignature(body, null, secret)).toBe(false);
  });
});
