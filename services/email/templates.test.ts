import { describe, expect, it } from "vitest";
import { renderQueuedEmail } from "./templates";

describe("queued order email rendering", () => {
  it("escapes product text before including it in the HTML email", () => {
    const email = renderQueuedEmail("order-confirmation", JSON.stringify({
      queueVersion: 1,
      orderNumber: `PE-${"A".repeat(32)}`,
      totalAmount: "19.50",
      items: [{
        name: `<img src=x onerror="alert(1)">`,
        quantity: 1,
        price: "19.50",
        unitSize: "100g",
      }],
    }));

    expect(email.html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(email.html).not.toContain("<img");
    expect(email.text).toContain(`<img src=x onerror="alert(1)">`);
  });

  it("rejects unknown templates and malformed data", () => {
    expect(() => renderQueuedEmail("refund-email", "{}")).toThrow(
      "Unsupported queued email template",
    );
    expect(() => renderQueuedEmail("order-confirmation", "{")).toThrow(
      "Queued email template data is invalid",
    );
  });
});
