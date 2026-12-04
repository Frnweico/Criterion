import fs from "node:fs/promises";

const ARRAY_MARKER = "const APPROVED_INSIGHTS: BlogPost[] = [";

function formatRecord(record, articleId) {
  const json = JSON.stringify(record, null, 2)
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n");
  return `\n  // Publishing queue: ${articleId}\n${json},`;
}

export function buildBlogPost({ row, body, image }) {
  const excerpt = body
    .flatMap((section) => section.paragraphs || [])
    .find(Boolean);
  if (!excerpt) throw new Error("Article body needs at least one paragraph for the excerpt");
  return {
    slug: row.slug,
    title: row.editorial_title,
    seoTitle: row.seo_title,
    excerpt,
    metaDescription: row.meta_description,
    date: row.publish_at.slice(0, 10),
    image: image.publicPath,
    imageAlt: row.hero_image_alt,
    cta: { label: row.cta_label, href: row.cta_url },
    body,
  };
}

export function insertBlogPost(source, record, articleId) {
  if (!source.includes(ARRAY_MARKER)) throw new Error("APPROVED_INSIGHTS array was not found");
  if (source.includes(`Publishing queue: ${articleId}`)) {
    throw new Error(`article_id already exists in blog source: ${articleId}`);
  }
  return source.replace(ARRAY_MARKER, `${ARRAY_MARKER}${formatRecord(record, articleId)}`);
}

export async function writeBlogPost({ blogPath, row, body, image }) {
  const source = await fs.readFile(blogPath, "utf8");
  const record = buildBlogPost({ row, body, image });
  await fs.writeFile(blogPath, insertBlogPost(source, record, row.article_id), "utf8");
  return record;
}
