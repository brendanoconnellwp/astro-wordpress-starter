// ---------------------------------------------------------------------------
// Environment validation
// ---------------------------------------------------------------------------

const rawUrl = import.meta.env.WORDPRESS_URL;

if (!rawUrl) {
  throw new Error(
    "[config] WORDPRESS_URL is required. Set it in your .env file.\n" +
      "  Example: WORDPRESS_URL=https://your-wordpress-site.com",
  );
}

try {
  new URL(rawUrl);
} catch {
  throw new Error(
    `[config] WORDPRESS_URL is not a valid URL: "${rawUrl}"\n` +
      "  Example: WORDPRESS_URL=https://your-wordpress-site.com",
  );
}

export const WORDPRESS_URL = rawUrl.replace(/\/+$/, "");
export const WP_API_BASE = `${WORDPRESS_URL}/wp-json/`;
export const WP_AUTH_TOKEN = import.meta.env.WP_AUTH_TOKEN || "";

// Warn if sending auth over plain HTTP in production
if (
  WP_AUTH_TOKEN &&
  WORDPRESS_URL.startsWith("http://") &&
  import.meta.env.PROD
) {
  console.warn(
    "[config] WARNING: WP_AUTH_TOKEN is being sent over HTTP in production. " +
      "Use HTTPS to protect credentials.",
  );
}

// ---------------------------------------------------------------------------
// Site configuration (all customizable via env, sensible defaults)
// ---------------------------------------------------------------------------

function envInt(key: string, fallback: number): number {
  const raw = import.meta.env[key];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const siteConfig = {
  name: import.meta.env.SITE_NAME || "My Site",
  tagline: import.meta.env.SITE_TAGLINE || "",
  postsPerPage: envInt("POSTS_PER_PAGE", 12),
  homepagePostCount: envInt("HOMEPAGE_POST_COUNT", 6),
  menus: {
    primary: import.meta.env.MENU_PRIMARY || "primary",
    footer: import.meta.env.MENU_FOOTER || "footer",
  },
  dateLocale: "en-US",
} as const;
