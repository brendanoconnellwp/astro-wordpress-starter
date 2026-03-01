# Astro WordPress Starter

A headless WordPress frontend built with [Astro](https://astro.build) and [Tailwind CSS v4](https://tailwindcss.com). Point it at any WordPress site with the REST API enabled and get a fast, static site with blog, pages, custom post types, ACF fields, and menus — no theme code required.

## Quick Start

```bash
# Clone and install
git clone <repo-url> my-site
cd my-site
npm install

# Configure
cp .env.example .env
# Edit .env — set WORDPRESS_URL to your WordPress site

# Develop
npm run dev

# Build
npm run build
npm run preview
```

## Requirements

- **Node.js** 18+
- **WordPress** site with REST API enabled (any host, any version 5.0+)
- **Optional:** [ACF](https://www.advancedcustomfields.com/) for custom fields and flexible content

## Configuration

All configuration lives in `.env`. To point at a different WordPress site, just change `WORDPRESS_URL`.

```env
# Required
WORDPRESS_URL=https://your-wordpress-site.com

# Optional: WordPress Application Password for draft/private content
# Generate at: WP Admin → Users → Profile → Application Passwords
# WP_AUTH_TOKEN=username:xxxx xxxx xxxx xxxx xxxx xxxx

# Optional: Site customization (sensible defaults if omitted)
# SITE_NAME=My Site
# SITE_TAGLINE=A headless WordPress site
# POSTS_PER_PAGE=12
# HOMEPAGE_POST_COUNT=6
# MENU_PRIMARY=primary
# MENU_FOOTER=footer
```

## What You Get

- **Blog** with pagination, categories, and tags (`/blog`, `/blog/page/2`, `/blog/category/...`, `/blog/tag/...`)
- **Pages** with full hierarchy support (`/about`, `/about/team`)
- **Custom Post Types** auto-discovered from WordPress (`/tools`, `/portfolio`, etc.)
- **ACF Integration** — flexible content layouts, custom fields, images, links
- **Menus** pulled from WordPress menu locations (with auto-generated fallback)
- **Static output** — deploy anywhere (Netlify, Vercel, Cloudflare Pages, S3, etc.)

## Project Structure

```
src/
├── components/
│   ├── blocks/          # ACF flexible content blocks
│   │   ├── HeroBlock.astro
│   │   ├── TextBlock.astro
│   │   ├── ImageTextBlock.astro
│   │   ├── CallToActionBlock.astro
│   │   ├── CardGridBlock.astro
│   │   └── ImageGalleryBlock.astro
│   ├── Header.astro
│   ├── Footer.astro
│   ├── Navigation.astro
│   ├── PostCard.astro
│   ├── Pagination.astro
│   ├── FeaturedImage.astro
│   ├── FlexibleContent.astro
│   └── ACFFields.astro
├── layouts/
│   └── BaseLayout.astro
├── lib/
│   ├── config.ts        # Env validation + site config
│   ├── wordpress.ts     # WP REST API client
│   └── sanitize.ts      # HTML sanitization
├── pages/
│   ├── index.astro
│   ├── blog/
│   ├── [...slug].astro  # WP pages (hierarchical)
│   └── [type]/           # Custom post types
├── styles/
│   └── global.css       # Tailwind + brand tokens
└── types/
    └── wordpress.ts     # TypeScript interfaces
```

## Theming

Brand colors are defined as CSS custom properties in `src/styles/global.css`:

```css
@theme {
  --color-brand: #2563eb;
  --color-brand-hover: #1e40af;
  --color-brand-light: #eff6ff;
}
```

Change these three values to re-theme the entire site. All components use `bg-brand`, `text-brand`, `bg-brand-light`, etc. instead of hardcoded color classes.

## WordPress Plugin

Copy `wordpress/headless-helper.php` to your WordPress site's `wp-content/mu-plugins/` directory. This mu-plugin provides:

- **Menu REST endpoints** — `/wp-json/headless-helper/v1/menus/{location}`
- **Site settings endpoint** — front page configuration
- **CORS headers** — localhost always allowed; set `HEADLESS_FRONTEND_URL` in `wp-config.php` for production
- **ACF REST API** support — exposes ACF fields on all public post types

### Production CORS

Add to your `wp-config.php`:

```php
define( 'HEADLESS_FRONTEND_URL', 'https://your-frontend-domain.com' );
```

## Security

- **HTML sanitization** — all WordPress content is sanitized before rendering (scripts, iframes, event handlers, javascript: URLs are stripped)
- **Content Security Policy** — CSP meta tag restricts script/style/image sources
- **No secrets in repo** — `.env` files are gitignored; auth tokens are never committed
- **HTTPS warning** — build warns if auth tokens are sent over HTTP in production

## Deployment

This builds to static HTML. Deploy the `dist/` folder to any static host:

```bash
npm run build
# Upload dist/ to your host
```

Popular options: [Netlify](https://netlify.com), [Vercel](https://vercel.com), [Cloudflare Pages](https://pages.cloudflare.com), or any web server.

Set your environment variables (`WORDPRESS_URL`, etc.) in your host's dashboard.

## License

MIT
