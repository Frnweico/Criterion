import { googleFetch } from "./google-auth.mjs";

const DOCS_SCOPE = "https://www.googleapis.com/auth/documents.readonly";

export function extractGoogleDocId(url) {
  const match = String(url || "").match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (!match) throw new Error("source_doc_url is not a Google Docs URL");
  return match[1];
}

function paragraphText(paragraph) {
  return (paragraph.elements || [])
    .map((element) => element.textRun?.content || "")
    .join("")
    .replace(/\n+$/g, "")
    .trim();
}

function headingLevel(namedStyleType) {
  const match = String(namedStyleType || "").match(/^HEADING_(\d)$/);
  return match ? Number(match[1]) : null;
}

function documentContent(document) {
  if (document.body?.content) return document.body.content;
  for (const tab of document.tabs || []) {
    const content = tab.documentTab?.body?.content;
    if (content) return content;
  }
  throw new Error("Google Doc has no readable body content");
}

export function extractArticleSection(document, sourceHeading) {
  const blocks = documentContent(document)
    .map((item) => item.paragraph)
    .filter(Boolean)
    .map((paragraph) => ({
      paragraph,
      text: paragraphText(paragraph),
      level: headingLevel(paragraph.paragraphStyle?.namedStyleType),
      list: Boolean(paragraph.bullet),
    }))
    .filter((block) => block.text);

  const normalizedTarget = sourceHeading.trim().toLocaleLowerCase("en");
  const start = blocks.findIndex(
    (block) => block.text.toLocaleLowerCase("en") === normalizedTarget,
  );
  if (start === -1) {
    throw new Error(`source_heading was not found exactly: ${sourceHeading}`);
  }

  const startLevel = blocks[start].level;
  const selected = [];
  for (const block of blocks.slice(start + 1)) {
    if (
      block.level !== null &&
      (startLevel === null ? block.level === 1 : block.level <= startLevel)
    ) {
      break;
    }
    selected.push(block);
  }

  const sections = [{ heading: "", paragraphs: [] }];
  for (const block of selected) {
    if (block.level !== null) {
      sections.push({ heading: block.text, paragraphs: [] });
    } else if (block.list) {
      const section = sections.at(-1);
      section.items ||= [];
      section.items.push(block.text);
    } else {
      sections.at(-1).paragraphs.push(block.text);
    }
  }

  const body = sections.filter(
    (section) => section.heading || section.paragraphs.length || section.items?.length,
  );
  if (!body.length) throw new Error("The selected Google Doc section has no article body");
  return body;
}

export function applyInternalLinks(body, links) {
  for (const link of links) {
    const matches = body.filter((section) =>
      section.paragraphs.some((paragraph) => paragraph.includes(link.label)),
    );
    if (matches.length !== 1) {
      throw new Error(`Internal-link label must appear in exactly one section: ${link.label}`);
    }
    if (matches[0].paragraphLink) {
      throw new Error("The existing renderer supports one approved paragraph link per section");
    }
    matches[0].paragraphLink = link;
  }
  return body;
}

export async function fetchArticleBody(sourceDocUrl, sourceHeading) {
  const id = extractGoogleDocId(sourceDocUrl);
  const response = await googleFetch(
    `https://docs.googleapis.com/v1/documents/${id}?includeTabsContent=true`,
    {},
    [DOCS_SCOPE],
  );
  return extractArticleSection(await response.json(), sourceHeading);
}
