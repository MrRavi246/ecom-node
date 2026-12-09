import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthorizedAdmin } from "../../../../lib/auth/authorization";
import { hasSameOrigin } from "../../../../lib/auth/origin";
import { loadEnv } from "../../../../lib/env";
import { isLorrigoConfigured } from "../../../../services/lorrigo/client";
import {
  cancelLorrigoShipment,
  createLorrigoShipment,
  getLorrigoLabel,
  getShipmentByOrderId,
  trackLorrigoShipment,
} from "../../../../services/lorrigo/shipment-service";

const lorrigoActionSchema = z.object({
  action: z.enum([
    "create_shipment",
    "track_shipment",
    "sync_tracking",
    "cancel_shipment",
    "download_label",
  ]),
  orderId: z.coerce.number().int().positive(),
  weight: z.coerce.number().positive().max(1000).optional(),
  length: z.coerce.number().positive().max(500).optional(),
  width: z.coerce.number().positive().max(500).optional(),
  height: z.coerce.number().positive().max(500).optional(),
  phone: z.string().max(20).optional(),
  courierId: z.union([z.string(), z.number()]).optional(),
});

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request, loadEnv().APP_URL)) {
    return NextResponse.json({ success: false, message: "Invalid request origin" }, { status: 403 });
  }

  const authResult = await getAuthorizedAdmin("admin:access");
  if (!authResult.admin) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: authResult.status ?? 401 },
    );
  }
  const admin = authResult.admin;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = lorrigoActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "Invalid request parameters" },
      { status: 400 },
    );
  }

  if (!isLorrigoConfigured()) {
    return NextResponse.json(
      {
        success: false,
        message: "Lorrigo API is not configured. Please add credentials to your .env file.",
      },
      { status: 422 },
    );
  }

  const { action, orderId, weight, length, width, height, phone, courierId } = parsed.data;

  switch (action) {
    case "create_shipment": {
      const result = await createLorrigoShipment(orderId, {
        ...(weight !== undefined ? { weight } : {}),
        ...(length !== undefined ? { length } : {}),
        ...(width !== undefined ? { width } : {}),
        ...(height !== undefined ? { height } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(courierId !== undefined ? { courier_id: courierId } : {}),
      });
      return NextResponse.json(result);
    }

    case "track_shipment":
    case "sync_tracking": {
      const shipment = await getShipmentByOrderId(orderId);
      if (!shipment) {
        return NextResponse.json({
          success: false,
          message: "No Lorrigo shipment found for this order.",
          data: null,
        });
      }
      const awb = shipment.awb_number || shipment.tracking_number || "";
      const result = await trackLorrigoShipment(awb, orderId);
      if (result.success) {
        const updatedShipment = await getShipmentByOrderId(orderId);
        return NextResponse.json({
          success: true,
          message: result.message,
          data: { shipment: updatedShipment, tracking: result.data },
        });
      }
      return NextResponse.json(result);
    }

    case "cancel_shipment": {
      const result = await cancelLorrigoShipment(orderId);
      return NextResponse.json(result);
    }

    case "download_label": {
      const result = await getLorrigoLabel(orderId);
      return NextResponse.json(result);
    }
  }
}
