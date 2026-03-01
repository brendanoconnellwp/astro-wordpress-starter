import { WORDPRESS_URL, WP_API_BASE, WP_AUTH_TOKEN } from "./config";
import { sanitizeHtml } from "./sanitize";
import type {
  WPPost,
  WPPage,
  WPPostType,
  WPTerm,
  WPMenuItem,
  WPMenuTreeItem,
  WPPaginatedResponse,
  WPSiteSettings,
} from "../types/wordpress";

// ---------------------------------------------------------------------------
// In-memory cache (deduplicates concurrent requests during build)
// ---------------------------------------------------------------------------

const cache = new Map<string, Promise<unknown>>();

function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  if (cache.has(key)) return cache.get(key) as Promise<T>;
  const promise = fn().catch((e) => {
    cache.delete(key); // don't cache failures
    throw e;
  });
  cache.set(key, promise);
  return promise;
}

// ---------------------------------------------------------------------------
// Base fetch
// ---------------------------------------------------------------------------

async function fetchAPI<T>(
  endpoint: string,
  params: Record<string, string | number> = {},
): Promise<T> {
  const url = new URL(endpoint.replace(/^\//, ""), WP_API_BASE);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  const headers: Record<string, string> = {};
  if (WP_AUTH_TOKEN) {
    headers["Authorization"] = `Basic ${btoa(WP_AUTH_TOKEN)}`;
  }

  const res = await fetch(url.toString(), { headers });

  if (!res.ok) {
    throw new Error(`WP API error ${res.status}: ${url.pathname}${url.search}`);
  }

  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error(
      `WP API returned non-JSON response (${contentType}) for ${url.pathname}${url.search}`,
    );
  }

  return res.json() as Promise<T>;
}

async function fetchWithHeaders<T>(
  endpoint: string,
  params: Record<string, string | number> = {},
): Promise<{ data: T; total: number; totalPages: number }> {
  const url = new URL(endpoint.replace(/^\//, ""), WP_API_BASE);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  const headers: Record<string, string> = {};
  if (WP_AUTH_TOKEN) {
    headers["Authorization"] = `Basic ${btoa(WP_AUTH_TOKEN)}`;
  }

  const res = await fetch(url.toString(), { headers });

  if (!res.ok) {
    throw new Error(`WP API error ${res.status}: ${url.pathname}${url.search}`);
  }

  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error(
      `WP API returned non-JSON response (${contentType}) for ${url.pathname}${url.search}`,
    );
  }

  const total = Number(res.headers.get("X-WP-Total") || "0");
  const totalPages = Number(res.headers.get("X-WP-TotalPages") || "1");
  const data = (await res.json()) as T;

  return { data, total, totalPages };
}

// ---------------------------------------------------------------------------
// Fetch all pages (parallel pagination)
// ---------------------------------------------------------------------------

async function fetchAllPages<T>(
  endpoint: string,
  params: Record<string, string | number> = {},
): Promise<T[]> {
  const perPage = Number(params.per_page) || 100;
  const first = await fetchWithHeaders<T[]>(endpoint, { ...params, per_page: perPage, page: 1 });

  if (first.totalPages <= 1) return first.data;

  const remaining = await Promise.all(
    Array.from({ length: first.totalPages - 1 }, (_, i) =>
      fetchAPI<T[]>(endpoint, { ...params, per_page: perPage, page: i + 2 }),
    ),
  );

  return [first.data, ...remaining].flat();
}

// ---------------------------------------------------------------------------
// Posts
// ---------------------------------------------------------------------------

const EMBED = "_embed" as const;

export function getPosts(perPage = 100): Promise<WPPost[]> {
  return cached(`posts:${perPage}`, async () => {
    try {
      return await fetchAllPages<WPPost>("/wp/v2/posts", { per_page: perPage, [EMBED]: 1 });
    } catch (e) {
      console.warn("[WP] Failed to fetch posts:", (e as Error).message);
      return [];
    }
  });
}

export async function getPostsPaginated(
  page = 1,
  perPage = 10,
): Promise<WPPaginatedResponse<WPPost>> {
  try {
    const { data, total, totalPages } = await fetchWithHeaders<WPPost[]>("/wp/v2/posts", {
      page,
      per_page: perPage,
      [EMBED]: 1,
    });
    return { data, total, totalPages };
  } catch (e) {
    console.warn("[WP] Failed to fetch paginated posts:", (e as Error).message);
    return { data: [], total: 0, totalPages: 0 };
  }
}

export async function getPostBySlug(slug: string): Promise<WPPost | undefined> {
  const posts = await fetchAPI<WPPost[]>("/wp/v2/posts", { slug, [EMBED]: 1 });
  return posts[0];
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

export function getPages(): Promise<WPPage[]> {
  return cached("pages", async () => {
    try {
      return await fetchAllPages<WPPage>("/wp/v2/pages", { per_page: 100, [EMBED]: 1 });
    } catch (e) {
      console.warn("[WP] Failed to fetch pages:", (e as Error).message);
      return [];
    }
  });
}

export async function getPageBySlug(slug: string): Promise<WPPage | undefined> {
  const pages = await fetchAPI<WPPage[]>("/wp/v2/pages", { slug, [EMBED]: 1 });
  return pages[0];
}

export async function getPageById(id: number): Promise<WPPage | undefined> {
  try {
    return await fetchAPI<WPPage>(`/wp/v2/pages/${id}`, { [EMBED]: 1 });
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------------------
// Custom Post Types
// ---------------------------------------------------------------------------

const BUILT_IN_TYPES = ["post", "page", "attachment", "nav_menu_item", "wp_block", "wp_template", "wp_template_part", "wp_navigation", "wp_font_family", "wp_font_face", "wp_global_styles"];

export function getPostTypes(): Promise<WPPostType[]> {
  return cached("postTypes", async () => {
    try {
      const types = await fetchAPI<Record<string, WPPostType>>("/wp/v2/types");
      return Object.values(types).filter((t) => !BUILT_IN_TYPES.includes(t.slug));
    } catch (e) {
      console.warn("[WP] Failed to fetch post types:", (e as Error).message);
      return [];
    }
  });
}

export async function getPostsByType(restBase: string, perPage = 100): Promise<WPPost[]> {
  return fetchAllPages<WPPost>(`/wp/v2/${restBase}`, { per_page: perPage, [EMBED]: 1 });
}

export async function getPostsByTypePaginated(
  restBase: string,
  page = 1,
  perPage = 10,
): Promise<WPPaginatedResponse<WPPost>> {
  const { data, total, totalPages } = await fetchWithHeaders<WPPost[]>(`/wp/v2/${restBase}`, {
    page,
    per_page: perPage,
    [EMBED]: 1,
  });
  return { data, total, totalPages };
}

export async function getPostByTypeAndSlug(
  restBase: string,
  slug: string,
): Promise<WPPost | undefined> {
  const posts = await fetchAPI<WPPost[]>(`/wp/v2/${restBase}`, { slug, [EMBED]: 1 });
  return posts[0];
}

// ---------------------------------------------------------------------------
// Taxonomies / Terms
// ---------------------------------------------------------------------------

export function getTerms(taxonomy: string): Promise<WPTerm[]> {
  return cached(`terms:${taxonomy}`, async () => {
    try {
      return await fetchAllPages<WPTerm>(`/wp/v2/${taxonomy}`, { per_page: 100 });
    } catch (e) {
      console.warn(`[WP] Failed to fetch terms (${taxonomy}):`, (e as Error).message);
      return [];
    }
  });
}

export async function getTermBySlug(taxonomy: string, slug: string): Promise<WPTerm | undefined> {
  const terms = await fetchAPI<WPTerm[]>(`/wp/v2/${taxonomy}`, { slug });
  return terms[0];
}

export async function getPostsByTerm(
  taxonomy: string,
  termId: number,
  page = 1,
  perPage = 10,
): Promise<WPPaginatedResponse<WPPost>> {
  const paramKey = taxonomy === "categories" ? "categories" : taxonomy === "tags" ? "tags" : taxonomy;
  const { data, total, totalPages } = await fetchWithHeaders<WPPost[]>("/wp/v2/posts", {
    [paramKey]: termId,
    page,
    per_page: perPage,
    [EMBED]: 1,
  });
  return { data, total, totalPages };
}

// ---------------------------------------------------------------------------
// Menus (requires headless-helper mu-plugin)
// ---------------------------------------------------------------------------

export async function getMenuByLocation(location: string): Promise<WPMenuItem[]> {
  try {
    return await fetchAPI<WPMenuItem[]>(`/headless-helper/v1/menus/${location}`);
  } catch {
    return [];
  }
}

export function buildMenuTree(items: WPMenuItem[]): WPMenuTreeItem[] {
  const map = new Map<number, WPMenuTreeItem>();
  const roots: WPMenuTreeItem[] = [];

  const sorted = [...items].sort((a, b) => a.menu_order - b.menu_order);

  for (const item of sorted) {
    map.set(item.id, {
      id: item.id,
      title: item.title.rendered,
      url: transformUrl(item.url),
      classes: item.classes?.filter(Boolean) || [],
      children: [],
    });
  }

  for (const item of sorted) {
    const node = map.get(item.id)!;
    if (item.parent && map.has(item.parent)) {
      map.get(item.parent)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export async function getMenuTree(location: string): Promise<WPMenuTreeItem[]> {
  const items = await getMenuByLocation(location);
  return buildMenuTree(items);
}

// ---------------------------------------------------------------------------
// Site Settings (requires headless-helper mu-plugin)
// ---------------------------------------------------------------------------

export async function getSiteSettings(): Promise<WPSiteSettings> {
  try {
    return await fetchAPI<WPSiteSettings>("/headless-helper/v1/settings");
  } catch {
    return { page_on_front: 0, page_for_posts: 0, show_on_front: "posts" };
  }
}

// ---------------------------------------------------------------------------
// URL Transformation
// ---------------------------------------------------------------------------

export function transformUrl(url: string): string {
  if (!url) return "/";
  try {
    const parsed = new URL(url, WORDPRESS_URL);
    const wpHost = new URL(WORDPRESS_URL).host;
    if (parsed.host === wpHost) {
      return parsed.pathname.replace(/\/$/, "") || "/";
    }
  } catch {
    // not absolute — return as-is
  }
  return url;
}

export function transformContent(html: string): string {
  if (!html) return "";
  const wpOrigin = WORDPRESS_URL.replace(/\/$/, "");
  return sanitizeHtml(html.replaceAll(wpOrigin, ""));
}

// ---------------------------------------------------------------------------
// Page path helpers (hierarchical pages)
// ---------------------------------------------------------------------------

export function buildPagePaths(pages: WPPage[]): { slug: string; page: WPPage }[] {
  const byId = new Map(pages.map((p) => [p.id, p]));

  function getPath(page: WPPage): string {
    const segments: string[] = [page.slug];
    let current = page;
    while (current.parent && byId.has(current.parent)) {
      current = byId.get(current.parent)!;
      segments.unshift(current.slug);
    }
    return segments.join("/");
  }

  return pages.map((page) => ({
    slug: getPath(page),
    page,
  }));
}
