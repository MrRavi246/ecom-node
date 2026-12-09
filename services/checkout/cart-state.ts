import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { loadEnv } from "@/lib/env";

const cartCookieName = "pe-cart";
const adjustmentCookieName = "pe-checkout-adjustments";

const cartItemSchema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive().nullable(),
  quantity: z.number().int().min(1).max(99),
}).strict();

const cartSchema = z.array(cartItemSchema).max(30);

const adjustmentsSchema = z.object({
  couponCode: z.string().trim().max(50).nullable(),
  loyaltyPoints: z.number().int().min(0).max(1_000_000),
}).strict();

export type CartState = z.infer<typeof cartSchema>;
export type CheckoutAdjustments = z.infer<typeof adjustmentsSchema>;

export const emptyCheckoutAdjustments: CheckoutAdjustments = {
  couponCode: null,
  loyaltyPoints: 0,
};

export class CartCookieError extends Error {
  constructor() {
    super("Cart data could not be verified");
    this.name = "CartCookieError";
  }
}

function signPayload(payload: string): string {
  return createHmac("sha256", loadEnv().AUTH_SECRET).update(payload).digest("hex");
}

function encodeSigned(value: unknown): string {
  const payload = Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${payload}.${signPayload(payload)}`;
}

function decodeSigned<T>(value: string, schema: z.ZodType<T>): T {
  if (value.length > 3500) throw new CartCookieError();
  const [payload, signature, extra] = value.split(".");
  if (!payload || !signature || extra !== undefined || !/^[a-f0-9]{64}$/.test(signature)) {
    throw new CartCookieError();
  }

  const expected = Buffer.from(signPayload(payload), "hex");
  const received = Buffer.from(signature, "hex");
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    throw new CartCookieError();
  }

  try {
    const parsed: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const result = schema.safeParse(parsed);
    if (!result.success) throw new CartCookieError();
    return result.data;
  } catch (error) {
    if (error instanceof CartCookieError) throw error;
    throw new CartCookieError();
  }
}

export function decodeCartCookie(value: string | undefined): CartState {
  if (!value) return [];
  return decodeSigned(value, cartSchema);
}

export function decodeAdjustmentsCookie(value: string | undefined): CheckoutAdjustments {
  if (!value) return { ...emptyCheckoutAdjustments };
  return decodeSigned(value, adjustmentsSchema);
}

export function encodeCartCookie(cart: CartState): string {
  const parsed = cartSchema.safeParse(cart);
  if (!parsed.success) throw new CartCookieError();
  return encodeSigned(parsed.data);
}

export function encodeAdjustmentsCookie(value: CheckoutAdjustments): string {
  const parsed = adjustmentsSchema.safeParse(value);
  if (!parsed.success) throw new CartCookieError();
  return encodeSigned(parsed.data);
}

export async function readCartState(): Promise<CartState> {
  const jar = await cookies();
  return decodeCartCookie(jar.get(cartCookieName)?.value);
}

export async function readCheckoutAdjustments(): Promise<CheckoutAdjustments> {
  const jar = await cookies();
  return decodeAdjustmentsCookie(jar.get(adjustmentCookieName)?.value);
}

function cookieOptions() {
  const { NODE_ENV } = loadEnv();
  return {
    httpOnly: true,
    secure: NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  };
}

export async function writeCartState(cart: CartState): Promise<void> {
  const value = encodeCartCookie(cart);
  if (value.length > 3500) throw new CartCookieError();
  const jar = await cookies();
  jar.set(cartCookieName, value, cookieOptions());
}

export async function writeCheckoutAdjustments(value: CheckoutAdjustments): Promise<void> {
  const signedValue = encodeAdjustmentsCookie(value);
  const jar = await cookies();
  jar.set(adjustmentCookieName, signedValue, cookieOptions());
}

export async function clearCartState(): Promise<void> {
  const jar = await cookies();
  const options = cookieOptions();
  jar.set(cartCookieName, "", { ...options, maxAge: 0 });
  jar.set(adjustmentCookieName, "", { ...options, maxAge: 0 });
}
