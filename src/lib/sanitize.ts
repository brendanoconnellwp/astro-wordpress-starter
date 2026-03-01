// ---------------------------------------------------------------------------
// Lightweight HTML sanitization — no dependencies
//
// Threat model: WordPress is a trusted CMS, but plugin output and user-
// generated content may include scripts, iframes, or event handlers.
// ---------------------------------------------------------------------------

/** Tags that are always stripped (with their content). */
const STRIP_TAGS_RE =
  /<(script|iframe|object|embed|style|link|meta|base)\b[^>]*>[\s\S]*?<\/\1\s*>|<(script|iframe|object|embed|style|link|meta|base)\b[^>]*\/?>/gi;

/** on* event handler attributes. */
const ON_HANDLER_RE = /\s+on\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;

/** javascript: URLs in href/src/action attributes. */
const JS_URL_RE = /\s+(href|src|action)\s*=\s*(?:"javascript:[^"]*"|'javascript:[^']*')/gi;

/**
 * Sanitize HTML from WordPress content.
 * Strips dangerous tags, event handlers, and javascript: URLs.
 */
export function sanitizeHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(STRIP_TAGS_RE, "")
    .replace(ON_HANDLER_RE, "")
    .replace(JS_URL_RE, "");
}

/**
 * Strip ALL HTML tags — for titles that may contain markup or entities.
 * Returns plain text.
 */
export function sanitizeTitle(html: string): string {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, "");
}
