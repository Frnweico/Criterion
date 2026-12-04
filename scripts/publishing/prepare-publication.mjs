import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fetchArticleBody, applyInternalLinks } from "./extract-google-doc.mjs";
import { fetchQueueRows, selectDueRows, updateQueueRow } from "./fetch-queue.mjs";
import { optimiseHero } from "./optimise-hero.mjs";
import { parseInternalLinks, validateArticle } from "./validate-article.mjs";
import { writeBlogPost } from "./write-article.mjs";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDirectory, "..", "..");

function argument(name, fallback) {
  const prefix = `--${name}=`;
  return process.argv.find((value) => value.startsWith(prefix))?.slice(prefix.length) ?? fallback;
}

const mode = argument("mode", "dry-run");
const articleId = argument("article-id", "");
const manifestPath = path.resolve(
  process.env.PUBLISHING_MANIFEST_PATH || path.join(repoRoot, ".publishing-run.json"),
);
if (!new Set(["dry-run", "publish"]).has(mode)) throw new Error(`Unknown mode: ${mode}`);
if (mode === "publish" && process.env.ENABLE_PRODUCTION_PUBLISHING !== "true") {
  throw new Error("Production publishing is disabled; set ENABLE_PRODUCTION_PUBLISHING=true after approval");
}

const [rows, pageSource, sitemapSource, seoSource] = await Promise.all([
  fetchQueueRows(),
  fs.readFile(path.join(repoRoot, "src/app/insights/[slug]/page.tsx"), "utf8"),
  fs.readFile(path.join(repoRoot, "src/app/sitemap.ts"), "utf8"),
  fs.readFile(path.join(repoRoot, "src/lib/seo.ts"), "utf8"),
]);

const decisions = selectDueRows(rows, { articleId: articleId || undefined });
const manifest = {
  mode,
  createdAt: new Date().toISOString(),
  processed: [],
  refused: decisions
    .filter((decision) => !decision.accepted)
    .map(({ row, reason }) => ({ article_id: row.article_id, reason })),
};

for (const decision of decisions.filter((item) => item.accepted)) {
  const { row } = decision;
  let image;
  try {
    if (mode === "publish") {
      await updateQueueRow(row, { status: "Publishing", last_error: "" });
    }
    const links = parseInternalLinks(row.internal_links);
    const body = applyInternalLinks(
      await fetchArticleBody(row.source_doc_url, row.source_heading),
      links,
    );
    image = await optimiseHero({
      repoRoot,
      slug: row.slug,
      url: row.hero_image_drive_url,
    });
    const currentBlogSource = await fs.readFile(path.join(repoRoot, "src/lib/blog.ts"), "utf8");
    const validation = await validateArticle({
      row,
      body,
      image,
      blogSource: currentBlogSource,
      pageSource,
      sitemapSource,
      seoSource,
      repoRoot,
    });
    const record = await writeBlogPost({
      blogPath: path.join(repoRoot, "src/lib/blog.ts"),
      row,
      body,
      image,
    });
    manifest.processed.push({
      article_id: row.article_id,
      rowNumber: row.rowNumber,
      headerMap: row.headerMap,
      slug: row.slug,
      publicUrl: `https://www.criterionhomesltd.com/insights/${row.slug}`,
      image: image.publicPath,
      cta: record.cta,
      internalLinks: validation.links,
      warnings: validation.warnings,
    });
  } catch (error) {
    if (image?.filePath) await fs.rm(image.filePath, { force: true });
    if (mode === "publish") {
      await updateQueueRow(row, { status: "Failed", last_error: error.message.slice(0, 500) });
    }
    manifest.processed.push({
      article_id: row.article_id,
      rowNumber: row.rowNumber,
      headerMap: row.headerMap,
      failed: true,
      error: error.message,
    });
  }
}

await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
console.log(JSON.stringify(manifest, null, 2));
if (manifest.processed.some((item) => item.failed)) process.exitCode = 1;
