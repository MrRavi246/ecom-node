import "server-only";

import { createHmac } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { loadEnv } from "@/lib/env";
import type { PaymentProvider, ProviderOrder, ProviderPayment } from "@/services/payments/PaymentProvider";
import { createRazorpayPaymentProvider } from "@/services/payments/RazorpayPaymentProvider";
import type { CartState, CheckoutAdjustments } from "./cart-state";
import { buildCheckoutQuote, type PaymentMethod } from "./checkout-data";
import { fromPaise, toPaise } from "./money";
import { awardLoyaltyForPaidOrder, redeemLoyaltyForOrder, reverseLoyaltyRedemptionForOrder } from "./loyalty-service";
import {
  isCapturedPaymentForOrder,
  isPaymentForOrder,
} from "@/services/payments/payment-validation";

type CheckoutDb = typeof prisma | Prisma.TransactionClient;

export type ShippingDetails = {
  fullName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
};

export type CreateCheckoutInput = {
  userId: number;
  cartItems: CartState;
  adjustments: CheckoutAdjustments;
  shipping: ShippingDetails;
  paymentMethod: PaymentMethod;
  idempotencyKey: string;
  saveAddress: boolean;
};

export type CheckoutOrderResult =
  | { kind: "cod"; orderNumber: string }
  | {
      kind: "online";
      orderNumber: string;
      providerOrderId: string;
      amountPaise: number;
      currency: string;
      alreadyPaid: boolean;
      publicKeyId: string;
    };

export class CheckoutError extends Error {
  constructor(
    message: string,
    readonly status: number = 400,
  ) {
    super(message);
    this.name = "CheckoutError";
  }
}

function requestFingerprint(input: CreateCheckoutInput): string {
  const { AUTH_SECRET } = loadEnv();
  const normalizedItems = [...input.cartItems].sort(
    (left, right) =>
      left.productId - right.productId ||
      (left.variantId ?? 0) - (right.variantId ?? 0),
  );
  const canonical = JSON.stringify({
    userId: input.userId,
    cartItems: normalizedItems,
    adjustments: input.adjustments,
    shipping: input.shipping,
    paymentMethod: input.paymentMethod,
  });
  return createHmac("sha256", AUTH_SECRET).update(canonical).digest("hex");
}

export function createOrderNumber(userId: number, idempotencyKey: string): string {
  const { AUTH_SECRET } = loadEnv();
  const digest = createHmac("sha256", AUTH_SECRET)
    .update(`${userId}:${idempotencyKey}`)
    .digest("hex")
    .slice(0, 32)
    .toUpperCase();
  return `PE-${digest}`;
}

async function queueOrderConfirmation(
  db: CheckoutDb,
  input: {
    email: string;
    fullName: string;
    orderNumber: string;
    totalAmount: string;
    items: Array<{ product_name: string; quantity: number | null; price: unknown; unit_size: string | null }>;
  },
) {
  await db.mail_queue.create({
    data: {
      recipient_email: input.email,
      recipient_name: input.fullName,
      subject: `Order confirmation - ${input.orderNumber}`,
      template_name: "order-confirmation",
      template_data: JSON.stringify({
        queueVersion: 1,
        orderNumber: input.orderNumber,
        totalAmount: input.totalAmount,
        items: input.items.map((item) => ({
          name: item.product_name,
          quantity: item.quantity ?? 1,
          price: String(item.price),
          unitSize: item.unit_size ?? "",
        })),
      }),
      status: "pending",
      attempts: 0,
      max_attempts: 3,
      scheduled_at: new Date(),
    },
  });
}

async function addOrderPaymentLog(
  db: CheckoutDb,
  input: {
    orderId: number;
    providerOrderId?: string | null;
    providerPaymentId?: string | null;
    eventType: string;
    status: string;
    payload?: Record<string, string | number | boolean | null>;
  },
) {
  await db.payment_logs.create({
    data: {
      order_id: input.orderId,
      razorpay_order_id: input.providerOrderId ?? null,
      razorpay_payment_id: input.providerPaymentId ?? null,
      event_type: input.eventType,
      status: input.status,
      payload: input.payload ? JSON.stringify(input.payload) : null,
    },
  });
}

async function createOrReadOrder(input: CreateCheckoutInput) {
  const orderNumber = createOrderNumber(input.userId, input.idempotencyKey);
  const fingerprint = requestFingerprint(input);

  return prisma.$transaction(async (transaction) => {
    const userRows = await transaction.$queryRaw<Array<{ id: number }>>`
      SELECT id FROM users WHERE id = ${input.userId} FOR UPDATE
    `;
    if (userRows.length === 0) throw new CheckoutError("Customer account not found", 401);

    const user = await transaction.users.findUnique({
      where: { id: input.userId },
      select: {
        email: true,
        email_verified: true,
        first_order_offer_eligible: true,
        first_order_offer_redeemed: true,
      },
    });
    if (!user || !user.email_verified) {
      throw new CheckoutError("Verify your email address before placing an order", 403);
    }

    const existing = await transaction.orders.findUnique({
      where: { order_number: orderNumber },
    });
    if (existing) {
      if (
        existing.user_id !== input.userId ||
        existing.transaction_reference !== `checkout:${fingerprint}`
      ) {
        throw new CheckoutError(
          "This checkout attempt was already used with different details. Start a new checkout.",
          409,
        );
      }
      if (existing.status === "Cancelled" || existing.payment_status === "Failed") {
        throw new CheckoutError("This checkout attempt is no longer active. Start a new one.", 409);
      }
      return { order: existing, user, created: false };
    }

    if (input.adjustments.couponCode) {
      const couponRows = await transaction.$queryRaw<Array<{ id: number }>>`
        SELECT id FROM coupons
        WHERE code = ${input.adjustments.couponCode.trim().toUpperCase()}
          AND deleted_at IS NULL
        FOR UPDATE
      `;
      if (couponRows.length === 0) {
        throw new CheckoutError("The coupon code is no longer valid. Remove it and try again.");
      }
    }

    const quote = await buildCheckoutQuote(
      transaction,
      input.cartItems,
      input.adjustments,
      input.userId,
      input.paymentMethod,
    );
    if (quote.couponError) throw new CheckoutError(quote.couponError);
    if (input.adjustments.loyaltyPoints > 0 && quote.loyaltyError) {
      throw new CheckoutError(quote.loyaltyError);
    }
    if (input.paymentMethod === "ONLINE" && quote.totalPaise < 100) {
      throw new CheckoutError("Online payments require at least ₹1 payable after discounts.");
    }

    const coupon = quote.couponId
      ? await transaction.coupons.findUnique({
          where: { id: quote.couponId },
          select: { discount_type: true, discount_value: true },
        })
      : null;
    const addressCount = await transaction.user_addresses.count({
      where: { user_id: input.userId },
    });
    if (input.saveAddress || addressCount === 0) {
      if (addressCount === 0) {
        await transaction.user_addresses.updateMany({
          where: { user_id: input.userId },
          data: { is_default: false },
        });
      }
      await transaction.user_addresses.create({
        data: {
          user_id: input.userId,
          address_title: "Home",
          full_name: input.shipping.fullName,
          address_line1: input.shipping.addressLine1,
          address_line2: input.shipping.addressLine2 || null,
          city: input.shipping.city,
          state: input.shipping.state,
          pincode: input.shipping.pincode,
          phone: input.shipping.phone,
          is_default: addressCount === 0,
        },
      });
    }

    const order = await transaction.orders.create({
      data: {
        order_number: orderNumber,
        user_id: input.userId,
        total_amount: fromPaise(quote.totalPaise),
        status: input.paymentMethod === "COD" ? "Placed" : "Pending_Payment",
        payment_status: "Pending",
        payment_method:
          input.paymentMethod === "COD" ? "Cash on Delivery" : "Razorpay / Online Payment",
        transaction_reference: `checkout:${fingerprint}`,
        coupon_id: quote.couponId,
        coupon_code: quote.couponCode,
        coupon_discount_type: coupon?.discount_type ?? null,
        coupon_discount_value: coupon?.discount_value ?? "0.00",
        coupon_discount_amount: fromPaise(quote.couponDiscountPaise),
        subtotal_amount: fromPaise(quote.subtotalPaise),
        shipping_amount: fromPaise(quote.shippingPaise),
        shipping_name: input.shipping.fullName,
        shipping_address_line1: input.shipping.addressLine1,
        shipping_address_line2: input.shipping.addressLine2 || null,
        shipping_city: input.shipping.city,
        shipping_state: input.shipping.state,
        shipping_pincode: input.shipping.pincode,
        shipping_phone: input.shipping.phone,
        has_free_jar: quote.hasFreeGift,
      },
    });

    await transaction.order_items.createMany({
      data: [
        ...quote.items.map((item) => ({
          order_id: order.id,
          product_name: item.name,
          quantity: item.quantity,
          price: fromPaise(item.unitPricePaise),
          unit_size: item.unitSize,
          image_path: item.imagePath,
        })),
        ...(quote.hasFreeGift
          ? [
              {
                order_id: order.id,
                product_name: "1 × Random Organic Spice Jar (First Order Free Gift)",
                quantity: 1,
                price: "0.00",
                unit_size: "Glass Jar",
                image_path: "assets/images/hero img/1.webp",
              },
            ]
          : []),
      ],
    });

    if (quote.hasFreeGift) {
      await transaction.users.update({
        where: { id: input.userId },
        data: { first_order_offer_redeemed: true },
      });
    }

    if (quote.couponId && quote.couponDiscountPaise > 0) {
      await transaction.coupon_usage.create({
        data: {
          coupon_id: quote.couponId,
          coupon_code: quote.couponCode ?? "",
          user_id: input.userId,
          order_id: order.id,
          discount_amount: fromPaise(quote.couponDiscountPaise),
          eligible_subtotal: fromPaise(quote.eligibleCouponSubtotalPaise),
          order_total: fromPaise(quote.totalPaise),
        },
      });
    }

    if (quote.loyaltyPoints > 0) {
      await redeemLoyaltyForOrder(
        transaction,
        input.userId,
        order.id,
        orderNumber,
        quote.loyaltyPoints,
      );
    }

    const orderItems = quote.items.map((item) => ({
      product_name: item.name,
      quantity: item.quantity,
      price: fromPaise(item.unitPricePaise),
      unit_size: item.unitSize,
    }));
    if (quote.hasFreeGift) {
      orderItems.push({
        product_name: "1 × Random Organic Spice Jar (First Order Free Gift)",
        quantity: 1,
        price: "0.00",
        unit_size: "Glass Jar",
      });
    }
    if (input.paymentMethod === "COD") {
      await queueOrderConfirmation(transaction, {
        email: user.email,
        fullName: input.shipping.fullName,
        orderNumber,
        totalAmount: fromPaise(quote.totalPaise),
        items: orderItems,
      });
    }

    return { order, user, created: true };
  });
}

async function ensureProviderOrder(
  provider: PaymentProvider,
  order: {
    id: number;
    order_number: string;
    total_amount: unknown;
    razorpay_order_id: string | null;
  },
  idempotencyKey: string,
): Promise<ProviderOrder> {
  const amountPaise = toPaise(String(order.total_amount));
  if (order.razorpay_order_id) {
    if (order.razorpay_order_id.startsWith("order_")) {
      return {
        providerOrderId: order.razorpay_order_id,
        amountPaise,
        currency: "INR",
      };
    }
    throw new CheckoutError("Payment order is still being prepared. Please retry shortly.", 409);
  }

  let providerOrder: ProviderOrder | null = null;
  try {
    providerOrder = await provider.findOrderByReceipt(order.order_number);
    if (!providerOrder) {
      providerOrder = await provider.createOrder({
        orderId: order.order_number,
        amountPaise,
        currency: "INR",
        idempotencyKey,
      });
    }
  } catch {
    try {
      providerOrder = await provider.findOrderByReceipt(order.order_number);
    } catch {
      providerOrder = null;
    }
    if (!providerOrder) {
      console.error("Razorpay order creation failed", { orderId: order.id });
      throw new CheckoutError("Online payment could not be initialized. Please try again.", 503);
    }
  }

  if (
    providerOrder.amountPaise !== amountPaise ||
    providerOrder.currency !== "INR" ||
    !providerOrder.providerOrderId
  ) {
    console.error("Razorpay order amount validation failed", { orderId: order.id });
    throw new CheckoutError("Online payment could not be validated. Please contact support.", 502);
  }

  const stored = await prisma.orders.updateMany({
    where: {
      id: order.id,
      payment_status: "Pending",
      razorpay_order_id: null,
    },
    data: { razorpay_order_id: providerOrder.providerOrderId },
  });
  if (stored.count === 0) {
    const current = await prisma.orders.findUnique({ where: { id: order.id } });
    if (current?.razorpay_order_id !== providerOrder.providerOrderId) {
      throw new CheckoutError("Payment order changed unexpectedly. Please contact support.", 409);
    }
  } else {
    await prisma.payment_logs.create({
      data: {
        order_id: order.id,
        razorpay_order_id: providerOrder.providerOrderId,
        event_type: "order.created",
        status: "created",
        payload: JSON.stringify({ amountPaise, currency: "INR" }),
      },
    });
  }

  return providerOrder;
}

export async function createCheckoutOrder(
  input: CreateCheckoutInput,
  provider?: PaymentProvider,
): Promise<CheckoutOrderResult> {
  if (
    !Number.isSafeInteger(input.userId) ||
    input.userId <= 0 ||
    input.idempotencyKey.length < 16 ||
    input.idempotencyKey.length > 100
  ) {
    throw new CheckoutError("Checkout details are invalid");
  }

  const { order } = await createOrReadOrder(input);
  if (input.paymentMethod === "COD") {
    return { kind: "cod", orderNumber: order.order_number };
  }
  if (order.status === "Cancelled" || order.payment_status === "Failed") {
    throw new CheckoutError("This payment attempt is no longer active. Start a new one.", 409);
  }

  const paymentProvider = provider ?? createRazorpayPaymentProvider();
  const providerOrder = await ensureProviderOrder(
    paymentProvider,
    order,
    input.idempotencyKey,
  );
  return {
    kind: "online",
    orderNumber: order.order_number,
    providerOrderId: providerOrder.providerOrderId,
    amountPaise: providerOrder.amountPaise,
    currency: providerOrder.currency,
    alreadyPaid: order.payment_status === "Paid",
    publicKeyId: loadEnv().RAZORPAY_KEY_ID ?? "",
  };
}

export async function finalizeCapturedPayment(input: {
  providerOrderId: string;
  payment: ProviderPayment;
  callbackSignature?: string;
}): Promise<{ orderNumber: string; alreadyProcessed: boolean }> {
  const initialOrder = await prisma.orders.findFirst({
    where: { razorpay_order_id: input.providerOrderId },
    select: {
      id: true,
      user_id: true,
      order_number: true,
      razorpay_order_id: true,
      razorpay_payment_id: true,
      total_amount: true,
      payment_status: true,
      status: true,
    },
  });
  if (!initialOrder || !isCapturedPaymentForOrder(initialOrder, input.payment)) {
    throw new CheckoutError("Payment details could not be validated", 400);
  }

  return prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT id FROM users WHERE id = ${initialOrder.user_id} FOR UPDATE`;
    const order = await transaction.orders.findUnique({
      where: { id: initialOrder.id },
      include: { order_items: true },
    });
    if (!order) throw new CheckoutError("Order not found", 404);
    if (order.payment_status === "Paid") {
      if (order.razorpay_payment_id !== input.payment.providerPaymentId) {
        throw new CheckoutError("A different payment has already been recorded for this order", 409);
      }
      return { orderNumber: order.order_number, alreadyProcessed: true };
    }
    if (order.status !== "Pending_Payment" || order.payment_status !== "Pending") {
      throw new CheckoutError("This order is no longer awaiting payment", 409);
    }

    const duplicatePayment = await transaction.orders.findFirst({
      where: {
        razorpay_payment_id: input.payment.providerPaymentId,
        id: { not: order.id },
      },
      select: { id: true },
    });
    if (duplicatePayment) throw new CheckoutError("Payment has already been applied", 409);

    const updated = await transaction.orders.updateMany({
      where: {
        id: order.id,
        razorpay_order_id: input.providerOrderId,
        payment_status: "Pending",
        status: "Pending_Payment",
      },
      data: {
        payment_status: "Paid",
        status: "Placed",
        razorpay_payment_id: input.payment.providerPaymentId,
        payment_signature: input.callbackSignature ?? null,
        paid_at: new Date(),
      },
    });
    if (updated.count !== 1) {
      throw new CheckoutError("Order payment state changed. Please refresh your order.", 409);
    }

    await awardLoyaltyForPaidOrder(transaction, order);
    const user = await transaction.users.findUnique({
      where: { id: order.user_id },
      select: { email: true },
    });
    if (!user?.email) throw new CheckoutError("Customer email address is unavailable", 409);
    await queueOrderConfirmation(transaction, {
      email: user.email,
      fullName: order.shipping_name ?? "",
      orderNumber: order.order_number,
      totalAmount: String(order.total_amount),
      items: order.order_items.map((item) => ({
        product_name: item.product_name,
        quantity: item.quantity,
        price: item.price,
        unit_size: item.unit_size,
      })),
    });
    await addOrderPaymentLog(transaction, {
      orderId: order.id,
      providerOrderId: input.providerOrderId,
      providerPaymentId: input.payment.providerPaymentId,
      eventType: "payment.captured",
      status: "processed",
      payload: { amountPaise: input.payment.amountPaise, currency: input.payment.currency },
    });

    return { orderNumber: order.order_number, alreadyProcessed: false };
  });
}

export async function failPendingPayment(input: {
  providerOrderId: string;
  payment: ProviderPayment;
}): Promise<{ alreadyProcessed: boolean }> {
  const order = await prisma.orders.findFirst({
    where: { razorpay_order_id: input.providerOrderId },
    select: {
      id: true,
      user_id: true,
      order_number: true,
      razorpay_order_id: true,
      total_amount: true,
      payment_status: true,
      status: true,
      has_free_jar: true,
    },
  });
  if (!order || !isPaymentForOrder(order, input.payment, false)) {
    throw new CheckoutError("Payment details could not be validated", 400);
  }
  if (input.payment.captured) {
    throw new CheckoutError("A captured payment cannot be marked failed", 400);
  }

  return prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT id FROM users WHERE id = ${order.user_id} FOR UPDATE`;
    const updated = await transaction.orders.updateMany({
      where: {
        id: order.id,
        payment_status: "Pending",
        status: "Pending_Payment",
      },
      data: { payment_status: "Failed", status: "Cancelled" },
    });
    if (updated.count === 0) {
      const current = await transaction.orders.findUnique({
        where: { id: order.id },
        select: { payment_status: true, status: true },
      });
      if (current?.payment_status === "Failed" && current.status === "Cancelled") {
        return { alreadyProcessed: true };
      }
      throw new CheckoutError("This order can no longer be marked failed", 409);
    }

    await transaction.coupon_usage.deleteMany({ where: { order_id: order.id } });
    await reverseLoyaltyRedemptionForOrder(
      transaction,
      order.id,
      order.user_id,
      order.order_number,
    );
    if (order.has_free_jar) {
      const remainingOrders = await transaction.orders.count({
        where: {
          user_id: order.user_id,
          id: { not: order.id },
          status: { not: "Cancelled" },
        },
      });
      if (remainingOrders === 0) {
        await transaction.users.updateMany({
          where: { id: order.user_id },
          data: { first_order_offer_redeemed: false },
        });
      }
    }
    await addOrderPaymentLog(transaction, {
      orderId: order.id,
      providerOrderId: input.providerOrderId,
      providerPaymentId: input.payment.providerPaymentId,
      eventType: "payment.failed",
      status: "processed",
      payload: { amountPaise: input.payment.amountPaise, currency: input.payment.currency },
    });
    return { alreadyProcessed: false };
  });
}
