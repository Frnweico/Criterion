import fs from "node:fs/promises";
import path from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { SITE_ORIGIN } from "./config.mjs";
import { updateQueueRow } from "./fetch-queue.mjs";

function argument(name, fallback = "") {
  const prefix = `--${name}=`;
  return process.argv.find((value) => value.startsWith(prefix))?.slice(prefix.length) ?? fallback;
}

function requirePattern(html, pattern, message) {
  if (!pattern.test(html)) throw new Error(message);
}

export async function verifyArticleHtml(html, item) {
  const escapedUrl = item.publicUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  requirePattern(html, /<h1\b[^>]*>/i, "Missing visible H1");
  if ((html.match(/<h1\b/gi) || []).length !== 1) throw new Error("Article must render exactly one H1");
  requirePattern(html, new RegExp(`<link[^>]+rel=["']canonical["'][^>]+href=["']${escapedUrl}`), "Missing canonical URL");
  requirePattern(html, /<meta[^>]+property=["']og:title["']/i, "Missing Open Graph title");
  requirePattern(html, /<meta[^>]+name=["']twitter:card["']/i, "Missing Twitter metadata");
  requirePattern(html, /application\/ld\+json/i, "Missing Article JSON-LD");
  requirePattern(html, /["']@type["']\s*:\s*["']Article["']/i, "JSON-LD is not Article type");
  requirePattern(html, new RegExp(`href=["']${item.cta.href.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`), "Missing CTA");
  for (const link of item.internalLinks) {
    requirePattern(html, new RegExp(`href=["']${link.href.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`), `Missing internal link: ${link.href}`);
  }
}

async function fetchWithRetry(url, attempts = 20) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, { redirect: "follow" });
      if (response.ok) return response;
      lastError = new Error(`${url} returned HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    if (attempt < attempts) await wait(15_000);
  }
  throw lastError;
}

const manifestPath = path.resolve(argument("manifest", ".publishing-run.json"));
const commit = argument("commit");
const writeBack = process.argv.includes("--write-back");
const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));

for (const item of manifest.processed.filter((entry) => !entry.failed)) {
  try {
    const response = await fetchWithRetry(item.publicUrl);
    const html = await response.text();
    await verifyArticleHtml(html, item);
    const sitemap = await (await fetchWithRetry(`${SITE_ORIGIN}/sitemap.xml`)).text();
    if (!sitemap.includes(item.publicUrl) || !sitemap.includes(`${SITE_ORIGIN}${item.image}`)) {
      throw new Error("Sitemap is missing the article URL or hero image");
    }
    if (writeBack) {
      await updateQueueRow(
        { rowNumber: item.rowNumber, headerMap: item.headerMap },
        {
          status: "Published",
          published_url: item.publicUrl,
          published_commit: commit,
          last_error: "",
        },
      );
    }
  } catch (error) {
    if (writeBack) {
      await updateQueueRow(
        { rowNumber: item.rowNumber, headerMap: item.headerMap },
        { status: "Failed", last_error: error.message.slice(0, 500) },
      );
    }
    throw error;
  }
}
