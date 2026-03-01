// WordPress REST API type definitions

export interface WPMedia {
  id: number;
  source_url: string;
  alt_text: string;
  media_details: {
    width: number;
    height: number;
    sizes: Record<
      string,
      {
        source_url: string;
        width: number;
        height: number;
      }
    >;
  };
}

export interface WPTerm {
  id: number;
  name: string;
  slug: string;
  description: string;
  count: number;
  taxonomy: string;
  parent: number;
  link: string;
}

export interface WPPost {
  id: number;
  date: string;
  modified: string;
  slug: string;
  status: string;
  type: string;
  title: { rendered: string };
  content: { rendered: string; protected: boolean };
  excerpt: { rendered: string; protected: boolean };
  author: number;
  featured_media: number;
  link: string;
  categories?: number[];
  tags?: number[];
  acf?: Record<string, unknown>;
  _embedded?: {
    "wp:featuredmedia"?: WPMedia[];
    "wp:term"?: WPTerm[][];
    author?: { id: number; name: string; avatar_urls: Record<string, string> }[];
  };
}

export interface WPPage {
  id: number;
  date: string;
  modified: string;
  slug: string;
  status: string;
  type: string;
  title: { rendered: string };
  content: { rendered: string; protected: boolean };
  excerpt: { rendered: string; protected: boolean };
  author: number;
  featured_media: number;
  parent: number;
  menu_order: number;
  link: string;
  acf?: Record<string, unknown>;
  _embedded?: {
    "wp:featuredmedia"?: WPMedia[];
    author?: { id: number; name: string; avatar_urls: Record<string, string> }[];
  };
}

export interface WPPostType {
  slug: string;
  name: string;
  description: string;
  rest_base: string;
  has_archive: boolean;
  hierarchical: boolean;
  taxonomies: string[];
  _links: Record<string, unknown>;
}

export interface WPMenuItem {
  id: number;
  title: { rendered: string };
  url: string;
  menu_order: number;
  parent: number;
  object: string;
  object_id: number;
  type: string;
  classes: string[];
}

export interface WPMenuTreeItem {
  id: number;
  title: string;
  url: string;
  classes: string[];
  children: WPMenuTreeItem[];
}

// ACF types

export interface ACFImage {
  id: number;
  url: string;
  alt: string;
  width: number;
  height: number;
  sizes: Record<string, string>;
}

export interface ACFLink {
  title: string;
  url: string;
  target: string;
}

export interface ACFFlexibleLayout {
  acf_fc_layout: string;
  [key: string]: unknown;
}

// API response helpers

export interface WPPaginatedResponse<T> {
  data: T[];
  total: number;
  totalPages: number;
}

export interface WPSiteSettings {
  page_on_front: number;
  page_for_posts: number;
  show_on_front: "page" | "posts";
}
