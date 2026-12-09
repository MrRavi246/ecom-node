import { fromPaise } from "./money";

export type CartItemInput = {
  productId: number;
  variantId: number | null;
  quantity: number;
};

export type CatalogVariant = {
  id: number;
  unitSize: string;
  pricePaise: number;
  imagePath: string;
};

export type CatalogProduct = {
  id: number;
  name: string;
  category: string;
  pricePaise: number;
  imagePath: string;
  stockStatus: string;
  unitSizes: string;
  variants: CatalogVariant[];
};

export type PricedCartLine = {
  productId: number;
  variantId: number | null;
  name: string;
  category: string;
  unitSize: string;
  imagePath: string;
  quantity: number;
  unitPricePaise: number;
  originalUnitPricePaise: number;
  discountPercent: number;
  lineTotalPaise: number;
};

export type CartPricing = {
  items: PricedCartLine[];
  subtotalPaise: number;
};

export class CartPricingError extends Error {
  constructor(
    message: string,
    readonly code: "INVALID_CART" | "PRODUCT_UNAVAILABLE" | "INVALID_VARIANT",
  ) {
    super(message);
    this.name = "CartPricingError";
  }
}

export function getPetJarDiscountPercentage(
  productName: string,
  unitSize: string,
  quantity: number,
): number {
  if (!unitSize.toLowerCase().includes("pet")) return 0;
  const garlic = productName.toLowerCase().includes("garlic");
  if (garlic) return quantity >= 3 ? 20 : quantity >= 2 ? 15 : 0;
  return quantity >= 5 ? 30 : quantity >= 3 ? 25 : quantity >= 2 ? 15 : 0;
}

export function calculateCartPricing(
  cartItems: CartItemInput[],
  products: CatalogProduct[],
): CartPricing {
  const productById = new Map(products.map((product) => [product.id, product]));
  const seen = new Set<string>();
  const items = cartItems.map((cartItem) => {
    if (
      !Number.isSafeInteger(cartItem.productId) ||
      cartItem.productId <= 0 ||
      !Number.isSafeInteger(cartItem.quantity) ||
      cartItem.quantity < 1 ||
      cartItem.quantity > 99
    ) {
      throw new CartPricingError("Cart details are invalid", "INVALID_CART");
    }

    const key = `${cartItem.productId}:${cartItem.variantId ?? "base"}`;
    if (seen.has(key)) {
      throw new CartPricingError("Duplicate cart items are invalid", "INVALID_CART");
    }
    seen.add(key);

    const product = productById.get(cartItem.productId);
    if (
      !product ||
      product.stockStatus.toLowerCase().replaceAll("_", " ").includes("out of stock")
    ) {
      throw new CartPricingError("A product in your cart is unavailable", "PRODUCT_UNAVAILABLE");
    }

    let variant: CatalogVariant | undefined;
    if (product.variants.length > 0) {
      variant = product.variants.find((candidate) => candidate.id === cartItem.variantId);
      if (!variant) {
        throw new CartPricingError("A selected product option is unavailable", "INVALID_VARIANT");
      }
    } else if (cartItem.variantId !== null) {
      throw new CartPricingError("A selected product option is unavailable", "INVALID_VARIANT");
    }

    const originalUnitPricePaise = variant?.pricePaise ?? product.pricePaise;
    if (!Number.isSafeInteger(originalUnitPricePaise) || originalUnitPricePaise < 0) {
      throw new CartPricingError("A product price is invalid", "PRODUCT_UNAVAILABLE");
    }

    const unitSize =
      variant?.unitSize ??
      product.unitSizes.split(",").map((value) => value.trim()).find(Boolean) ??
      "100g";
    const discountPercent = getPetJarDiscountPercentage(
      product.name,
      unitSize,
      cartItem.quantity,
    );
    const unitPricePaise = Math.round(
      (originalUnitPricePaise * (100 - discountPercent)) / 100,
    );
    const lineTotalPaise = unitPricePaise * cartItem.quantity;

    if (!Number.isSafeInteger(lineTotalPaise)) {
      throw new CartPricingError("Cart total exceeds the supported range", "INVALID_CART");
    }

    return {
      productId: product.id,
      variantId: variant?.id ?? null,
      name: product.name,
      category: product.category,
      unitSize,
      imagePath: variant?.imagePath || product.imagePath,
      quantity: cartItem.quantity,
      unitPricePaise,
      originalUnitPricePaise,
      discountPercent,
      lineTotalPaise,
    };
  });

  const subtotalPaise = items.reduce((total, item) => total + item.lineTotalPaise, 0);
  if (!Number.isSafeInteger(subtotalPaise)) {
    throw new CartPricingError("Cart total exceeds the supported range", "INVALID_CART");
  }

  return { items, subtotalPaise };
}

export function serializePricedLine(line: PricedCartLine) {
  return {
    ...line,
    unitPrice: fromPaise(line.unitPricePaise),
    originalUnitPrice: fromPaise(line.originalUnitPricePaise),
    lineTotal: fromPaise(line.lineTotalPaise),
  };
}
