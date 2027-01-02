// Public browsing only; private actions keep their own session checks.
const PUBLIC_PATHS: RegExp[] = [
  /^\/$/,
  /^\/search\/?$/,
  /^\/swaps?\/?$/,
  /^\/cars-for-sale\/[^/]+(\/[^/]+)?\/?$/,
  /^\/marketplace(\/[^/]+)?\/?$/,
  /^\/(login|signup|forgot-password|reset-password)\/?$/,
  /^\/legal\/.+/,
  /^\/community-standards\/?$/,
  /^\/businesses(\/[^/]+)?\/?$/,
  /^\/cars(\/.*)?$/,
  /^\/issues\/?$/,
  /^\/meets(\/[^/]+)?\/?$/,
  /^\/groups\/?$/,
  /^\/ev-chargers(\/(home|community))?\/?$/,
  /^\/fuel-prices\/?$/,
  /^\/go\/[^/]+\/?$/,
  /^\/c\/[^/]+\/?$/,
  /^\/i\/[^/]+\/?$/,
  /^\/plus\/?$/,
  /^\/sell-free\/?$/,
  /^\/sell-breaking\/?$/,
  /^\/swap-free\/?$/,
  /^\/diagnose\/?$/,
  /^\/tech(\/[a-z0-9-]+)?\/?$/,
  /^\/shops(\/[^/]+)?\/?$/,
  /^\/store(\/[^/]+)?\/?$/,
  /^\/shop\/?$/,
  /^\/basket\/?$/,
  // Legacy Shopify product links redirect to the new storefront.
  /^\/products(\/.*)?$/,
];

export function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some((pattern) => pattern.test(pathname));
}
