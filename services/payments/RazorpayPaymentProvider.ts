import "server-only";

import Razorpay from "razorpay";
import { loadEnv } from "@/lib/env";
import {
  verifyRazorpayCallbackSignature,
  verifyRazorpayWebhookSignature,
} from "./razorpay-signatures";
import type {
  PaymentOrderRequest,
  PaymentProvider,
  ProviderOrder,
  ProviderPayment,
} from "./PaymentProvider";

export class RazorpayPaymentProvider implements PaymentProvider {
  private readonly client: Razorpay;
  private readonly keySecret: string;
  private readonly webhookSecret: string;

  constructor(keyId: string, keySecret: string, webhookSecret: string) {
    if (!keyId || !keySecret || !webhookSecret) {
      throw new Error("Razorpay credentials are incomplete");
    }
    this.client = new Razorpay({ key_id: keyId, key_secret: keySecret });
    this.keySecret = keySecret;
    this.webhookSecret = webhookSecret;
  }

  async createOrder(input: PaymentOrderRequest): Promise<ProviderOrder> {
    const result = await this.client.orders.create({
      amount: input.amountPaise,
      currency: input.currency,
      receipt: input.orderId,
      notes: { order_number: input.orderId, idempotency_key: input.idempotencyKey },
    });
    return {
      providerOrderId: result.id,
      amountPaise: Number(result.amount),
      currency: result.currency,
    };
  }

  async findOrderByReceipt(receipt: string): Promise<ProviderOrder | null> {
    const result = await this.client.orders.all({ receipt });
    const order = result.items.find((candidate) => candidate.receipt === receipt);
    if (!order) return null;
    return {
      providerOrderId: order.id,
      amountPaise: Number(order.amount),
      currency: order.currency,
    };
  }

  async fetchPayment(providerPaymentId: string): Promise<ProviderPayment> {
    const payment = await this.client.payments.fetch(providerPaymentId);
    return {
      providerPaymentId: payment.id,
      providerOrderId: payment.order_id,
      amountPaise: Number(payment.amount),
      currency: payment.currency,
      captured: payment.status === "captured",
    };
  }

  verifyCallback(payload: unknown, signature: string): boolean {
    return verifyRazorpayCallbackSignature(payload, signature, this.keySecret);
  }

  verifyWebhook(rawBody: Uint8Array, signature: string): boolean {
    return verifyRazorpayWebhookSignature(rawBody, signature, this.webhookSecret);
  }
}

export function createRazorpayPaymentProvider(): RazorpayPaymentProvider {
  const env = loadEnv();
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET || !env.RAZORPAY_WEBHOOK_SECRET) {
    throw new Error("Razorpay payment configuration is missing");
  }
  return new RazorpayPaymentProvider(
    env.RAZORPAY_KEY_ID,
    env.RAZORPAY_KEY_SECRET,
    env.RAZORPAY_WEBHOOK_SECRET,
  );
}
