import { auth } from "@/auth";
import { CartCookieError, readCartState } from "@/services/checkout/cart-state";

export async function GET() {
  try {
    const [session, cart] = await Promise.all([auth(), readCartState()]);
    return Response.json(
      {
        loggedIn: session?.user?.accountType === "customer",
        cartCount: cart.reduce((total, item) => total + item.quantity, 0),
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
          Vary: "Cookie",
        },
      },
    );
  } catch (error) {
    if (error instanceof CartCookieError) {
      return Response.json(
        { error: error.message },
        { status: 400, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    console.error("Storefront session status could not be loaded");
    return Response.json({ error: "Account status is unavailable" }, { status: 500 });
  }
}

