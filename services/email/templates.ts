import { z } from "zod";
import { formatRupees, toPaise } from "../checkout/money";

const orderConfirmationSchema = z.object({
  queueVersion: z.literal(1),
  orderNumber: z.string().regex(/^PE-[A-F0-9]{32}$/),
  totalAmount: z.string().regex(/^\d+(?:\.\d{1,2})?$/),
  items: z.array(z.object({
    name: z.string().min(1).max(255),
    quantity: z.number().int().positive().max(1_000),
    price: z.string().regex(/^\d+(?:\.\d{1,2})?$/),
    unitSize: z.string().max(100),
  })).max(100),
}).strict();

export interface RenderedQueuedEmail {
  text: string;
  html: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderQueuedEmail(
  templateName: string,
  templateData: string | null,
): RenderedQueuedEmail {
  if (templateName !== "order-confirmation") {
    throw new Error("Unsupported queued email template");
  }

  let rawData: unknown;
  try {
    rawData = JSON.parse(templateData ?? "");
  } catch {
    throw new Error("Queued email template data is invalid");
  }
  const parsed = orderConfirmationSchema.safeParse(rawData);
  if (!parsed.success) throw new Error("Queued email template data is invalid");

  const { orderNumber, totalAmount, items } = parsed.data;
  const lines = items.map((item) =>
    `${item.name}${item.unitSize ? ` (${item.unitSize})` : ""} × ${item.quantity} — ${formatRupees(toPaise(item.price))}`,
  );
  const escapedRows = items.map((item) => `
    <tr>
      <td>${escapeHtml(item.name)}${item.unitSize ? ` · ${escapeHtml(item.unitSize)}` : ""}</td>
      <td>${item.quantity}</td>
      <td>${escapeHtml(formatRupees(toPaise(item.price)))}</td>
    </tr>`,
  ).join("");

  return {
    text: [
      `Thank you for your order, ${orderNumber}.`,
      "",
      ...lines,
      "",
      `Order total: ${formatRupees(toPaise(totalAmount))}`,
    ].join("\n"),
    html: `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#1a241e">
      <h1>Thank you for your order</h1>
      <p>Your order <strong>${escapeHtml(orderNumber)}</strong> has been received.</p>
      <table cellpadding="8" cellspacing="0" style="border-collapse:collapse;width:100%">
        <thead><tr><th align="left">Item</th><th align="left">Quantity</th><th align="left">Unit price</th></tr></thead>
        <tbody>${escapedRows}</tbody>
      </table>
      <p><strong>Order total: ${escapeHtml(formatRupees(toPaise(totalAmount)))}</strong></p>
    </body></html>`,
  };
}
