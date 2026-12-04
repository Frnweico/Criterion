import fs from "node:fs/promises";
import path from "node:path";
import {
  DEFAULT_AUTHOR,
  SITE_ORIGIN,
} from "./config.mjs";
import { assessQueueRow } from "./fetch-queue.mjs";

const REQUIRED_FIELDS = [
  "article_id",
  "source_doc_url",
  "source_heading",
  "editorial_title",
  "seo_title",
  "slug",
  "meta_description",
  "publish_at",
  "hero_image_drive_url",
  "hero_image_alt",
  "cta_label",
  "cta_url",
  "author",
];

export function parseInternalLinks(value) {
  let links;
  try {
    links = JSON.parse(value);
  } catch (error) {
    throw new Error("internal_links must be a JSON array", { cause: error });
  }
  if (!Array.isArray(links) || !links.length) {
    throw new Error("internal_links must contain at least one approved internal link");
  }
  for (const link of links) {
    if (!link?.label?.trim() || !link?.href?.trim()) {
      throw new Error("Each internal link needs label and href");
    }
    const url = new URL(link.href, SITE_ORIGIN);
    if (url.origin !== SITE_ORIGIN || !link.href.startsWith("/")) {
      throw new Error(`Internal link must use a site-relative URL: ${link.href}`);
    }
  }
  return links;
}

export function existingSlugs(blogSource) {
  return new Set(
    [...blogSource.matchAll(/\bslug:\s*["']([^"']+)["']/g)].map((match) => match[1]),
  );
}

export function validateRendererInvariants(pageSource, sitemapSource, seoSource) {
  const h1Count = (pageSource.match(/<h1\b/g) || []).length;
  if (h1Count !== 1) throw new Error(`Insights renderer must contain exactly one H1; found ${h1Count}`);
  for (const token of ["articleMetadata", "articleJsonLd"]) {
    if (!pageSource.includes(token)) {
      throw new Error(`Insights renderer is missing ${token}`);
    }
  }
  for (const token of ["alternates", "canonical", "openGraph", "twitter"]) {
    if (!seoSource.includes(token)) throw new Error(`SEO metadata helper is missing ${token}`);
  }
  if (!sitemapSource.includes("BLOG_POSTS") || !sitemapSource.includes("images:")) {
    throw new Error("Sitemap is not generated from BLOG_POSTS with image entries");
  }
}

export async function validateInternalRoute(repoRoot, href, currentSlug, blogSource) {
  const url = new URL(href, SITE_ORIGIN);
  if (url.origin !== SITE_ORIGIN) throw new Error(`External internal link: ${href}`);
  const clean = url.pathname.replace(/^\//, "").replace(/\/$/, "");
  if (clean === `insights/${currentSlug}`) return;
  const direct = path.join(repoRoot, "src", "app", clean, "page.tsx");
  try {
    await fs.access(direct);
    return;
  } catch {}
  if (clean.startsWith("insights/")) {
    const linkedSlug = clean.slice("insights/".length);
    if (existingSlugs(blogSource).has(linkedSlug)) return;
  }
  throw new Error(`Internal link does not resolve to a repository route: ${href}`);
}

export async function validateArticle({
  row,
  body,
  image,
  blogSource,
  pageSource,
  sitemapSource,
  seoSource,
  repoRoot,
  now = new Date(),
}) {
  const errors = [];
  for (const field of REQUIRED_FIELDS) {
    if (!row[field]?.trim()) errors.push(`Missing required field: ${field}`);
  }
  const assessment = assessQueueRow(row, now);
  if (!assessment.accepted) errors.push(assessment.reason);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug || "")) {
    errors.push("slug must be lowercase and hyphenated");
  }
  if (existingSlugs(blogSource).has(row.slug)) errors.push(`Duplicate slug: ${row.slug}`);
  if (!Array.isArray(body) || !body.some((section) => section.paragraphs?.length)) {
    errors.push("Article body is missing");
  }
  if (!image?.publicPath || !image?.bytes || !image?.width || !image?.height) {
    errors.push("Hero image was not inspected and prepared");
  }
  if (row.author !== DEFAULT_AUTHOR) {
    errors.push(`author must be ${DEFAULT_AUTHOR} because the existing renderer owns the byline`);
  }

  let links = [];
  try {
    links = parseInternalLinks(row.internal_links);
  } catch (error) {
    errors.push(error.message);
  }
  try {
    validateRendererInvariants(pageSource, sitemapSource, seoSource);
  } catch (error) {
    errors.push(error.message);
  }
  for (const link of [...links, { href: row.cta_url, label: row.cta_label }]) {
    try {
      await validateInternalRoute(repoRoot, link.href, row.slug, blogSource);
    } catch (error) {
      errors.push(error.message);
    }
  }

  if (errors.length) throw new Error(errors.join("; "));
  return {
    warnings: [
      row.seo_title.length < 45 || row.seo_title.length > 65
        ? `SEO title is ${row.seo_title.length} characters`
        : null,
      row.meta_description.length < 130 || row.meta_description.length > 170
        ? `Meta description is ${row.meta_description.length} characters`
        : null,
    ].filter(Boolean),
    links,
    publishAt: assessment.publishAt,
  };
}
