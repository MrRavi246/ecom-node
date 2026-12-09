import { expect, test } from "@playwright/test";

test("home and shop routes render", async ({ page }) => {
  const home = await page.goto("/");
  expect(home?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { name: /trending in collections/i }),
  ).toBeVisible();

  const shop = await page.goto("/shop");
  expect(shop?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: /shop spices/i })).toBeVisible();
  await expect(page.getByPlaceholder("Search spices...")).toBeVisible();
});

test("product page renders for a catalog item", async ({ page }) => {
  const response = await page.goto("/product/1");
  expect(response?.status()).toBe(200);
  await expect(page.locator(".pdetail-title")).toBeVisible();
});

test("blog post linked in sitemap renders", async ({ page, request }) => {
  const sitemapResponse = await request.get("/sitemap.xml");
  expect(sitemapResponse.ok()).toBeTruthy();
  const sitemap = await sitemapResponse.text();
  const blogUrl = sitemap.match(
    /<loc>(https:\/\/pureera\.co\.in\/blog\/[^<]+)<\/loc>/,
  )?.[1];
  if (!blogUrl) throw new Error("Sitemap has no published blog URL");
  const postUrl = new URL(blogUrl);
  const response = await page.goto(`${postUrl.pathname}${postUrl.search}`);
  expect(response?.status()).toBe(200);
  await expect(page.locator(".article-main-title")).toBeVisible();
});

test("sitemap and legacy redirects are present", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  await expect(sitemap.text()).resolves.toContain("/product/");

  const productRedirect = await request.get("/product-details?id=1", {
    maxRedirects: 0,
  });
  expect(productRedirect.status()).toBe(301);
  expect(productRedirect.headers().location).toContain("/product/1");

  const phpRedirect = await request.get("/about.php", { maxRedirects: 0 });
  expect(phpRedirect.status()).toBe(301);
  expect(phpRedirect.headers().location).toContain("/about");

  const phpHeadRedirect = await request.head("/about.php", { maxRedirects: 0 });
  expect(phpHeadRedirect.status()).toBe(301);

  const webhookResponse = await request.post("/webhook.php", {
    headers: { origin: "http://127.0.0.1:3000" },
  });
  expect(webhookResponse.status()).not.toBe(301);
});
