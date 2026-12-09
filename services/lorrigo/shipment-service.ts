import { prisma } from "../../lib/prisma";
import { loadEnv } from "../../lib/env";
import { logLorrigoApiCall, lorrigoRequest } from "./client";
import {
  normalizeLorrigoStatus,
  resolveShippingPhone,
  verifyLorrigoWebhookSignature,
} from "./helpers";

export { normalizeLorrigoStatus, resolveShippingPhone, verifyLorrigoWebhookSignature };

export interface ShipmentOverrides {
  weight?: number;
  length?: number;
  width?: number;
  height?: number;
  phone?: string;
  courier_id?: string | number;
}

export interface LorrigoServiceResult<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
}

const SENSITIVE_KEYS = new Set([
  "token",
  "access_token",
  "api_key",
  "secret",
  "password",
  "authorization",
]);

function sanitizeApiResponse(data: unknown): unknown {
  if (Array.isArray(data)) {
    return data.map(sanitizeApiResponse);
  }
  if (data && typeof data === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(k.toLowerCase())) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = sanitizeApiResponse(v);
      }
    }
    return out;
  }
  return data;
}

function getPaymentMode(paymentMethod: string): "COD" | "Prepaid" {
  const method = paymentMethod.trim().toLowerCase();
  if (method.includes("cod") || method.includes("cash")) {
    return "COD";
  }
  return "Prepaid";
}

export async function getShipmentByOrderId(orderId: number) {
  return prisma.lorrigo_shipments.findFirst({
    where: { order_id: orderId },
  });
}

async function getOrCreateHubId(): Promise<string> {
  const hubRes = await lorrigoRequest<{ hubs?: Array<{ id?: string }> }>(
    "GET",
    "/pickup-address",
  );
  const existingId = hubRes.data?.hubs?.[0]?.id;
  if (hubRes.success && existingId) {
    return existingId;
  }

  const env = loadEnv();
  let address = env.LORRIGO_PICKUP_ADDRESS || "New Subhash B Street - Main Road";
  if (!address.includes("-") && !address.includes("/")) {
    address += " - Main Hub";
  }
  const pincode = env.LORRIGO_PICKUP_PINCODE || "360002";
  const pickupName = env.LORRIGO_PICKUP_NAME || "Pure Era Warehouse";

  const createHub = await lorrigoRequest<{ hub?: { id?: string } }>(
    "POST",
    "/pickup-address",
    {
      facilityName: pickupName,
      contactPersonName: env.LORRIGO_PICKUP_NAME || "Pure Era",
      phone: env.LORRIGO_PICKUP_PHONE || "9484888828",
      address,
      city: env.LORRIGO_PICKUP_CITY || "Rajkot",
      state: env.LORRIGO_PICKUP_STATE || "Gujarat",
      pincode,
      country: "India",
      rtoAddress: address,
      rtoPincode: pincode,
    },
  );

  const createdId = createHub.data?.hub?.id;
  if (createHub.success && createdId) {
    return createdId;
  }

  throw new Error(
    `Failed to create or retrieve Lorrigo pickup hub: ${createHub.error ?? "Unknown error"}`,
  );
}

export async function createLorrigoShipment(
  orderId: number,
  overrides: ShipmentOverrides = {},
): Promise<LorrigoServiceResult> {
  const existing = await getShipmentByOrderId(orderId);
  if (existing) {
    return {
      success: false,
      message: `Shipment already exists for this order (AWB: ${existing.awb_number ?? "N/A"}, Status: ${existing.shipment_status ?? "Unknown"})`,
      data: existing,
    };
  }

  const order = await prisma.orders.findUnique({
    where: { id: orderId },
    include: {
      users: {
        select: {
          first_name: true,
          last_name: true,
          email: true,
          phone: true,
        },
      },
      order_items: {
        select: {
          product_name: true,
          quantity: true,
          price: true,
          unit_size: true,
        },
      },
    },
  });

  if (!order) {
    return { success: false, message: "Order not found.", data: null };
  }

  if (order.status === "Pending_Payment") {
    return { success: false, message: "Cannot ship order with pending payment.", data: null };
  }
  if (order.status === "Cancelled") {
    return { success: false, message: "Cannot ship a cancelled order.", data: null };
  }
  if (order.status === "Delivered") {
    return { success: false, message: "Order is already delivered.", data: null };
  }

  const paymentMethodLower = order.payment_method.toLowerCase();
  if (
    (paymentMethodLower.includes("razorpay") || paymentMethodLower.includes("online")) &&
    order.payment_status !== "Paid"
  ) {
    return {
      success: false,
      message: "Online payment has not been confirmed yet.",
      data: null,
    };
  }

  const defaultAddr = await prisma.user_addresses.findFirst({
    where: { user_id: order.user_id },
    orderBy: [{ is_default: "desc" }, { id: "desc" }],
  });

  const phone = resolveShippingPhone([
    overrides.phone,
    order.shipping_phone,
    defaultAddr?.phone,
    order.users.phone,
  ]);
  if (!phone) {
    return {
      success: false,
      message: "Invalid or missing shipping phone number. Please update shipping details for this order.",
      data: null,
    };
  }

  const shippingName =
    order.shipping_name ||
    `${order.users.first_name ?? ""} ${order.users.last_name ?? ""}`.trim() ||
    defaultAddr?.full_name ||
    "Valued Customer";
  const addr1 = order.shipping_address_line1 || defaultAddr?.address_line1 || "";
  const addr2 = order.shipping_address_line2 || defaultAddr?.address_line2 || "";
  const city = order.shipping_city || defaultAddr?.city || "";
  const state = order.shipping_state || defaultAddr?.state || "";
  const pincode = order.shipping_pincode || defaultAddr?.pincode || "";

  if (!addr1 || !city || !pincode) {
    return {
      success: false,
      message: "No shipping address found for this order. Please add the address.",
      data: null,
    };
  }
  if (!/^[1-9][0-9]{5}$/.test(pincode)) {
    return {
      success: false,
      message: `Invalid delivery pincode: ${pincode}`,
      data: null,
    };
  }

  let hubId: string;
  try {
    hubId = await getOrCreateHubId();
  } catch (err) {
    return {
      success: false,
      message: `Pickup Hub Configuration Error: ${err instanceof Error ? err.message : String(err)}`,
      data: null,
    };
  }

  // Sync resolved shipping phone if missing/short on order
  if (!order.shipping_phone || order.shipping_phone.replace(/[^0-9]/g, "").length < 10) {
    await prisma.orders
      .update({ where: { id: order.id }, data: { shipping_phone: phone } })
      .catch(() => {});
  }

  const env = loadEnv();
  const paymentMode = getPaymentMode(order.payment_method);
  const codAmount = paymentMode === "COD" ? Number(order.total_amount) : 0;
  const weight = overrides.weight ?? env.LORRIGO_DEFAULT_WEIGHT ?? 0.5;
  const length = overrides.length ?? env.LORRIGO_DEFAULT_LENGTH ?? 10;
  const width = overrides.width ?? env.LORRIGO_DEFAULT_WIDTH ?? 10;
  const height = overrides.height ?? env.LORRIGO_DEFAULT_HEIGHT ?? 5;

  const productItems =
    order.order_items.length > 0
      ? order.order_items.map((item) => ({
          name: item.product_name,
          quantity: item.quantity,
          price: Number(item.price),
          sku: `PE-${item.product_name.slice(0, 15).toUpperCase().replace(/[^A-Z0-9]/g, "")}`,
        }))
      : [
          {
            name: "Pure Era Order Product",
            quantity: 1,
            price: Number(order.total_amount),
            sku: `PE-${order.order_number}`,
          },
        ];

  const fullAddress = `${addr1} ${addr2}`.trim() || `Address details for order ${order.order_number}`;

  const payload = {
    orderId: String(order.order_number),
    orderChannel: "CUSTOM",
    orderType: "domestic",
    pickupAddressId: hubId,
    amountToCollect: codAmount,
    sellerDetails: {
      name: env.LORRIGO_PICKUP_NAME || "Pure Era",
    },
    deliveryDetails: {
      isBusiness: false,
      fullName: shippingName,
      mobileNumber: phone,
      completeAddress: fullAddress,
      landmark: addr2 || city || "Near Main Road",
      pincode,
      city,
      state,
      billingIsSameAsDelivery: true,
    },
    productDetails: {
      products: productItems,
    },
    paymentMethod: {
      paymentMethod: paymentMode.toLowerCase(),
      collectableAmount: codAmount,
    },
    packageDetails: {
      deadWeight: String(weight),
      length: String(length),
      breadth: String(width),
      height: String(height),
      volumetricWeight: String(Number(((length * width * height) / 5000).toFixed(2))),
    },
  };

  const orderRes = await lorrigoRequest<Record<string, unknown>>(
    "POST",
    "/orders",
    payload,
    orderId,
  );
  if (!orderRes.success) {
    return {
      success: false,
      message: `Lorrigo order creation failed: ${orderRes.error ?? "Unknown API error"}`,
      data: null,
    };
  }

  const responseData = orderRes.data ?? {};
  const nestedOrderData = responseData.data as Record<string, unknown> | undefined;
  const lorrigoOrderId =
    (typeof responseData.id === "string" && responseData.id) ||
    (typeof nestedOrderData?.id === "string" && nestedOrderData.id) ||
    null;

  if (!lorrigoOrderId) {
    return {
      success: false,
      message: "Lorrigo order created but invalid order ID returned.",
      data: responseData,
    };
  }

  const ratesRes = await lorrigoRequest<{ rates?: Array<{ id?: string; name?: string }> }>(
    "GET",
    `/shipments/${lorrigoOrderId}/rates`,
    null,
    orderId,
  );
  const ratesList = ratesRes.data?.rates ?? [];

  let courierId = overrides.courier_id ?? null;
  let courierName: string | null = null;
  if (!courierId && ratesList.length > 0) {
    courierId = ratesList[0]?.id ?? null;
    courierName = ratesList[0]?.name ?? null;
  }

  let shipResponse: Awaited<ReturnType<typeof lorrigoRequest<Record<string, unknown>>>> | null =
    null;
  if (courierId) {
    shipResponse = await lorrigoRequest<Record<string, unknown>>(
      "POST",
      "/shipments",
      { order_id: lorrigoOrderId, courier_id: courierId },
      orderId,
    );
  }

  const shipData = (shipResponse?.data ?? {}) as Record<string, unknown>;
  const courierObj = shipData.courier as Record<string, unknown> | undefined;
  const lorrigoShipmentId =
    (typeof shipData.id === "string" && shipData.id) ||
    (typeof shipData.shipment_id === "string" && shipData.shipment_id) ||
    null;
  const awbNumber =
    (typeof shipData.awb === "string" && shipData.awb) ||
    (typeof shipData.awb_number === "string" && shipData.awb_number) ||
    null;
  courierName =
    (typeof courierObj?.name === "string" && courierObj.name) ||
    (typeof shipData.courier_name === "string" && shipData.courier_name) ||
    courierName;
  const labelUrl = typeof shipData.label_url === "string" ? shipData.label_url : null;
  const trackingUrl = typeof shipData.tracking_url === "string" ? shipData.tracking_url : null;

  const isShipSuccess = Boolean(shipResponse && shipResponse.success);
  const shipmentStatus = isShipSuccess ? "Created" : "Pending Recharge";
  const statusMessage = isShipSuccess
    ? `Shipment created successfully${awbNumber ? ` (AWB: ${awbNumber})` : ""}`
    : `Order created on Lorrigo (ID: ${lorrigoOrderId}), but courier booking pending: ${shipResponse?.error ?? "Insufficient balance or courier selection required"}`;

  await prisma.$transaction(async (tx) => {
    await tx.lorrigo_shipments.create({
      data: {
        order_id: orderId,
        lorrigo_shipment_id: lorrigoShipmentId,
        lorrigo_order_id: lorrigoOrderId,
        awb_number: awbNumber,
        courier_name: courierName,
        tracking_number: awbNumber,
        shipment_status: shipmentStatus,
        payment_mode: paymentMode,
        cod_amount: codAmount,
        package_weight: weight,
        package_length: length,
        package_width: width,
        package_height: height,
        label_url: labelUrl,
        tracking_url: trackingUrl,
        api_response: JSON.stringify({
          order_response: sanitizeApiResponse(responseData),
          rates_response: ratesList,
          shipment_response: sanitizeApiResponse(shipData),
        }),
        last_synced_at: new Date(),
      },
    });

    if (awbNumber) {
      await tx.orders.update({
        where: { id: orderId },
        data: { awb_number: awbNumber },
      });
    }
  });

  return {
    success: isShipSuccess,
    message: statusMessage,
    data: {
      lorrigo_order_id: lorrigoOrderId,
      shipment_id: lorrigoShipmentId,
      awb_number: awbNumber,
      courier: courierName,
      label_url: labelUrl,
      tracking_url: trackingUrl,
      rates: ratesList,
    },
  };
}

export async function trackLorrigoShipment(
  awbNumber: string,
  orderId?: number | null,
): Promise<LorrigoServiceResult> {
  let response: Awaited<ReturnType<typeof lorrigoRequest<Record<string, unknown>>>>;
  if (awbNumber) {
    response = await lorrigoRequest("GET", "/shipments/track", { awb: awbNumber }, orderId ?? null);
  } else if (orderId) {
    const shipment = await getShipmentByOrderId(orderId);
    if (!shipment?.lorrigo_order_id) {
      return {
        success: false,
        message: "No tracking number or Lorrigo order ID found.",
        data: null,
      };
    }
    response = await lorrigoRequest(
      "GET",
      `/orders/${shipment.lorrigo_order_id}`,
      null,
      orderId,
    );
  } else {
    return { success: false, message: "AWB number or order ID is required.", data: null };
  }

  if (!response.success) {
    return {
      success: false,
      message: `Tracking failed: ${response.error ?? "Unknown error"}`,
      data: null,
    };
  }

  const trackingData =
    (response.data?.data as Record<string, unknown> | undefined) ?? response.data ?? {};
  const status =
    (typeof trackingData.current_status === "string" && trackingData.current_status) ||
    (typeof trackingData.status === "string" && trackingData.status) ||
    null;

  if (orderId && status) {
    await prisma.lorrigo_shipments.updateMany({
      where: { order_id: orderId },
      data: { shipment_status: status.slice(0, 50), last_synced_at: new Date() },
    });
    const internalStatus = normalizeLorrigoStatus(status);
    if (internalStatus) {
      await prisma.orders.updateMany({
        where: { id: orderId, NOT: { status: internalStatus } },
        data: { status: internalStatus },
      });
    }
  }

  return {
    success: true,
    message: "Tracking data retrieved.",
    data: trackingData,
  };
}

export async function cancelLorrigoShipment(orderId: number): Promise<LorrigoServiceResult> {
  const shipment = await getShipmentByOrderId(orderId);
  if (!shipment) {
    return { success: false, message: "No Lorrigo shipment found for this order.", data: null };
  }

  const shipmentId = shipment.lorrigo_shipment_id;
  const lorrigoOrderId = shipment.lorrigo_order_id;
  if (!shipmentId && !lorrigoOrderId) {
    return {
      success: false,
      message: "Shipment has no Lorrigo ID for cancellation.",
      data: null,
    };
  }

  const endpoint = shipmentId
    ? `/shipments/${shipmentId}/cancel`
    : `/orders/${lorrigoOrderId}/cancel`;
  const response = await lorrigoRequest("POST", endpoint, {}, orderId);

  if (!response.success) {
    return {
      success: false,
      message: `Cancellation failed: ${response.error ?? "Unknown error"}`,
      data: null,
    };
  }

  await prisma.lorrigo_shipments.updateMany({
    where: { order_id: orderId },
    data: { shipment_status: "Cancelled", last_synced_at: new Date() },
  });

  return {
    success: true,
    message: "Shipment cancelled successfully.",
    data: response.data,
  };
}

export async function getLorrigoLabel(orderId: number): Promise<LorrigoServiceResult<{ label_url: string | null }>> {
  const shipment = await getShipmentByOrderId(orderId);
  if (!shipment) {
    return { success: false, message: "No shipment found for this order.", data: null };
  }
  if (shipment.label_url) {
    return {
      success: true,
      message: "Label URL retrieved.",
      data: { label_url: shipment.label_url },
    };
  }

  const targetId = shipment.lorrigo_shipment_id || shipment.lorrigo_order_id;
  if (!targetId) {
    return {
      success: false,
      message: "Shipment has no Lorrigo ID for label generation.",
      data: null,
    };
  }

  const response = await lorrigoRequest<Record<string, unknown>>(
    "GET",
    "/shipments/label",
    { shipment_id: targetId },
    orderId,
  );
  const nested = response.data?.data as Record<string, unknown> | undefined;
  const labelUrl =
    (typeof response.data?.label_url === "string" && response.data.label_url) ||
    (typeof response.data?.url === "string" && response.data.url) ||
    (typeof nested?.label_url === "string" && nested.label_url) ||
    null;

  if (labelUrl) {
    await prisma.lorrigo_shipments.updateMany({
      where: { order_id: orderId },
      data: { label_url: labelUrl },
    });
  }

  return {
    success: Boolean(labelUrl),
    message: labelUrl
      ? "Label retrieved."
      : (response.error ??
        "Label not available yet. Please assign courier and ensure wallet balance on Lorrigo portal."),
    data: { label_url: labelUrl },
  };
}

export async function handleLorrigoWebhook(
  payload: Record<string, unknown>,
): Promise<LorrigoServiceResult> {
  if (payload.test || payload.event === "test" || payload.event === "ping") {
    return {
      success: true,
      message: "Lorrigo webhook test ping received successfully.",
      data: null,
    };
  }

  const awb =
    (typeof payload.awb === "string" && payload.awb) ||
    (typeof payload.awb_number === "string" && payload.awb_number) ||
    (typeof payload.tracking_number === "string" && payload.tracking_number) ||
    null;
  const lorrigoStatus =
    (typeof payload.status === "string" && payload.status) ||
    (typeof payload.shipment_status === "string" && payload.shipment_status) ||
    (typeof payload.current_status === "string" && payload.current_status) ||
    null;
  const shipmentId =
    (typeof payload.shipment_id === "string" && payload.shipment_id) ||
    (typeof payload.id === "string" && payload.id) ||
    null;

  if (!awb && !shipmentId) {
    return {
      success: true,
      message: "Webhook received successfully (no AWB or shipment ID present).",
      data: null,
    };
  }

  let shipment = awb
    ? await prisma.lorrigo_shipments.findFirst({ where: { awb_number: awb } })
    : null;
  if (!shipment && shipmentId) {
    shipment = await prisma.lorrigo_shipments.findFirst({
      where: {
        OR: [{ lorrigo_shipment_id: shipmentId }, { lorrigo_order_id: shipmentId }],
      },
    });
  }

  if (!shipment) {
    return {
      success: true,
      message: "Webhook acknowledged (no matching shipment in local database).",
      data: null,
    };
  }

  if (shipment.shipment_status === lorrigoStatus) {
    return { success: true, message: "Status unchanged, skipping.", data: null };
  }

  await prisma.$transaction(async (tx) => {
    await tx.lorrigo_shipments.update({
      where: { id: shipment.id },
      data: {
        shipment_status: lorrigoStatus ? lorrigoStatus.slice(0, 50) : null,
        last_synced_at: new Date(),
      },
    });

    const internalStatus = normalizeLorrigoStatus(lorrigoStatus);
    if (internalStatus) {
      await tx.orders.update({
        where: { id: shipment.order_id },
        data: { status: internalStatus },
      });
    }
  });

  await logLorrigoApiCall({
    orderId: shipment.order_id,
    endpoint: "/webhook",
    method: "POST",
    httpStatus: 200,
    success: true,
    responseStatus: lorrigoStatus,
    shipmentId,
    awbNumber: awb,
  });

  return { success: true, message: "Webhook processed successfully.", data: null };
}
