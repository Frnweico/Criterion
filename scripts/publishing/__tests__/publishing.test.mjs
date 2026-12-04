import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  applyInternalLinks,
  extractArticleSection,
} from "../extract-google-doc.mjs";
import {
  assessQueueRow,
  parseQueueValues,
  selectDueRows,
} from "../fetch-queue.mjs";
import { optimiseHero } from "../optimise-hero.mjs";
import { validateArticle } from "../validate-article.mjs";
import { insertBlogPost } from "../write-article.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

function paragraph(text, style = "NORMAL_TEXT", bullet = false) {
  return {
    paragraph: {
      paragraphStyle: { namedStyleType: style },
      ...(bullet ? { bullet: { listId: "list-1" } } : {}),
      elements: [{ textRun: { content: `${text}\n` } }],
    },
  };
}

function controlledRow(overrides = {}) {
  return {
    article_id: "controlled-article",
    source_doc_url: "https://docs.google.com/document/d/test-document-id",
    source_heading: "Controlled article",
    editorial_title: "Controlled Publishing Test",
    seo_title: "Controlled Publishing Test for Criterion Homes",
    slug: "controlled-publishing-test",
    meta_description:
      "A controlled publishing automation test that verifies validation, article generation and refusal safeguards without publishing to production.",
    publish_at: "2026-12-04 08:00",
    hero_image_drive_url: "https://drive.google.com/file/d/test-image-id/view",
    hero_image_alt: "Contemporary terrace homes used for a controlled publishing test",
    cta_label: "Visit the contact page",
    cta_url: "/contact",
    internal_links: JSON.stringify([{ label: "contact page", href: "/contact" }]),
    author: "Criterion Homes Editorial Team",
    status: "Approved",
    published_url: "",
    published_commit: "",
    last_error: "",
    rowNumber: 6,
    firstColumnIndex: 1,
    headerMap: {},
    ...overrides,
  };
}

test("queue parser accepts the exact publishing schema", () => {
  const headers = [
    "article_id","source_doc_url","source_heading","editorial_title","seo_title","slug",
    "meta_description","publish_at","hero_image_drive_url","hero_image_alt","cta_label",
    "cta_url","internal_links","author","status","published_url","published_commit","last_error",
  ];
  const rows = parseQueueValues([
    [],
    ["", "Criterion Homes Publishing Queue"],
    [],
    [],
    ["", ...headers],
    ["", ...headers.map((header) => (header === "article_id" ? "test-1" : ""))],
  ]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].article_id, "test-1");
  assert.equal(rows[0].rowNumber, 6);
});

test("controlled Approved row is accepted when due", () => {
  const decision = assessQueueRow(controlledRow(), new Date("2026-12-04T08:00:00Z"));
  assert.equal(decision.accepted, true);
});

test("Draft row is refused", () => {
  const decision = assessQueueRow(controlledRow({ status: "Draft" }), new Date("2026-12-04T08:00:00Z"));
  assert.equal(decision.accepted, false);
  assert.match(decision.reason, /not eligible/);
});

test("future Scheduled row is refused", () => {
  const [decision] = selectDueRows(
    [controlledRow({ status: "Scheduled", publish_at: "2026-12-05 08:00" })],
    { now: new Date("2026-12-04T08:00:00Z") },
  );
  assert.equal(decision.accepted, false);
  assert.match(decision.reason, /future/);
});

test("Google Doc extraction stops at the next peer article heading", () => {
  const document = {
    body: {
      content: [
        paragraph("Controlled article", "HEADING_1"),
        paragraph("Read the contact page for the next step."),
        paragraph("What the test covers", "HEADING_2"),
        paragraph("Validation"),
        paragraph("Refusal safeguards", "NORMAL_TEXT", true),
        paragraph("Next article", "HEADING_1"),
        paragraph("This must not be extracted."),
      ],
    },
  };
  const body = applyInternalLinks(
    extractArticleSection(document, "Controlled article"),
    [{ label: "contact page", href: "/contact" }],
  );
  assert.equal(body.length, 2);
  assert.equal(body[0].paragraphLink.href, "/contact");
  assert.deepEqual(body[1].items, ["Refusal safeguards"]);
  assert.doesNotMatch(JSON.stringify(body), /must not be extracted/);
});

test("controlled article validates and duplicate slug is refused", async () => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "criterion-publishing-"));
  const image = await optimiseHero({
    repoRoot: tempRoot,
    slug: "controlled-publishing-test",
    url: "",
    localFile: path.join(repoRoot, "public/images/approach-hero-midtown.webp"),
  });
  const body = [
    {
      heading: "",
      paragraphs: ["Read the contact page for the controlled test."],
      paragraphLink: { label: "contact page", href: "/contact" },
    },
  ];
  const [blogSource, pageSource, sitemapSource, seoSource] = await Promise.all([
    fs.readFile(path.join(repoRoot, "src/lib/blog.ts"), "utf8"),
    fs.readFile(path.join(repoRoot, "src/app/insights/[slug]/page.tsx"), "utf8"),
    fs.readFile(path.join(repoRoot, "src/app/sitemap.ts"), "utf8"),
    fs.readFile(path.join(repoRoot, "src/lib/seo.ts"), "utf8"),
  ]);
  await validateArticle({
    row: controlledRow(),
    body,
    image,
    blogSource,
    pageSource,
    sitemapSource,
    seoSource,
    repoRoot,
    now: new Date("2026-12-04T08:00:00Z"),
  });
  await assert.rejects(
    validateArticle({
      row: controlledRow({ slug: "how-joint-venture-real-estate-works-nigeria" }),
      body,
      image,
      blogSource,
      pageSource,
      sitemapSource,
      seoSource,
      repoRoot,
      now: new Date("2026-12-04T08:00:00Z"),
    }),
    /Duplicate slug/,
  );
});

test("writer inserts a controlled record without changing the renderer", async () => {
  const source = await fs.readFile(path.join(repoRoot, "src/lib/blog.ts"), "utf8");
  const updated = insertBlogPost(
    source,
    {
      slug: "controlled-publishing-test",
      title: "Controlled Publishing Test",
      seoTitle: "Controlled Publishing Test for Criterion Homes",
      excerpt: "Controlled excerpt.",
      metaDescription: "Controlled description.",
      date: "2026-12-04",
      image: "/images/insights/controlled-publishing-test.webp",
      imageAlt: "Controlled image",
      cta: { label: "Contact", href: "/contact" },
      body: [{ heading: "", paragraphs: ["Controlled body."] }],
    },
    "controlled-article",
  );
  assert.match(updated, /Publishing queue: controlled-article/);
  assert.match(updated, /controlled-publishing-test/);
  assert.equal((updated.match(/const APPROVED_INSIGHTS/g) || []).length, 1);
});
