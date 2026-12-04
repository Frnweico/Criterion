export const QUEUE_HEADERS = [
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
  "internal_links",
  "author",
  "status",
  "published_url",
  "published_commit",
  "last_error",
];

export const ELIGIBLE_STATUSES = new Set(["Approved", "Scheduled"]);
export const PUBLISHING_TIME_ZONE = "Africa/Lagos";
export const SITE_ORIGIN = "https://www.criterionhomesltd.com";
export const DEFAULT_AUTHOR = "Criterion Homes Editorial Team";
export const MAX_HERO_BYTES = 500 * 1024;
export const MAX_HERO_WIDTH = 2400;

export function requiredEnvironment(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}
