export type MatchableProduct = {
  id: number;
  name: string;
  image?: string | null;
};

const STOP_TOKENS = new Set([
  "the",
  "and",
  "for",
  "with",
  "of",
  "in",
  "to",
  "by",
  "seasoning",
  "seasonings",
  "blend",
  "spice",
  "spices",
  "masala",
  "pure",
  "era",
  "pureera",
  "natural",
  "organic",
  "authentic",
  "signature",
  "gourmet",
  "premium",
  "farm",
  "fresh",
  "dehydrated",
  "pack",
  "pouch",
  "jar",
  "pet",
  "sachet",
  "bottle",
  "combo",
  "all",
  "one",
  "ultimate",
]);

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function stripParentheses(value: string): string {
  return value.replace(/\s*\([^)]*\)\s*/g, " ").trim();
}

function canonicalToken(token: string): string {
  if (token === "mixed") return "mix";
  if (token === "bap") return "baap";
  if (token === "chili" || token === "chilies" || token === "chillies") return "chilli";
  if (token.endsWith("s") && token.length > 4) return token.slice(0, -1);
  return token;
}

function extractDistinctiveTokens(value: string): Set<string> {
  const tokens = normalizeText(value)
    .split(/\s+/)
    .map(canonicalToken)
    .filter((token) => token.length > 1 && !STOP_TOKENS.has(token));
  return new Set(tokens);
}

function imageBasename(value: string | null | undefined): string {
  if (!value) return "";
  try {
    return decodeURIComponent(value).split("/").pop()?.toLowerCase().trim() ?? "";
  } catch {
    return value.split("/").pop()?.toLowerCase().trim() ?? "";
  }
}

/**
 * Resolves a section hint, tag, regex, or image path to the closest catalog product.
 */
export function matchProductByHint<T extends MatchableProduct>(
  products: readonly T[],
  hint: string | RegExp,
  imageHint?: string,
): T | undefined {
  if (!products.length) return undefined;

  if (hint instanceof RegExp) {
    return products.find((product) => hint.test(product.name));
  }

  const normalizedHint = normalizeText(stripParentheses(hint));
  if (normalizedHint) {
    const exactMatch = products.find((product) => {
      const base = normalizeText(stripParentheses(product.name));
      const full = normalizeText(product.name);
      return base === normalizedHint || full === normalizedHint;
    });
    if (exactMatch) return exactMatch;
  }

  const targetImage = imageBasename(imageHint);
  if (targetImage) {
    const byImage = products.find(
      (product) => imageBasename(product.image) === targetImage,
    );
    if (byImage) return byImage;
  }

  const hintTokens = extractDistinctiveTokens(stripParentheses(hint));
  if (!hintTokens.size) {
    for (const token of normalizeText(hint).split(/\s+/).map(canonicalToken)) {
      if (token.length > 1) hintTokens.add(token);
    }
  }
  if (!hintTokens.size) return undefined;

  let bestProduct: T | undefined;
  let bestScore = 0;

  for (const product of products) {
    const baseTokens = extractDistinctiveTokens(stripParentheses(product.name));
    const fullTokens = extractDistinctiveTokens(product.name);

    let baseMatches = 0;
    let fullMatches = 0;
    for (const token of hintTokens) {
      if (baseTokens.has(token)) baseMatches += 1;
      if (fullTokens.has(token)) fullMatches += 1;
    }

    if (baseMatches === 0 && fullMatches === 0) continue;

    // Prioritize matching the primary product title tokens before subtitle keywords
    const score = baseMatches * 10 + fullMatches * 2 - baseTokens.size * 0.1;
    if (score > bestScore) {
      bestScore = score;
      bestProduct = product;
    }
  }

  return bestProduct;
}
