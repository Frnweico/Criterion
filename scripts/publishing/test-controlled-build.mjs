import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { insertBlogPost } from "./write-article.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const blogPath = path.join(repoRoot, "src/lib/blog.ts");
const sourceImage = path.join(repoRoot, "public/images/approach-hero-midtown.webp");
const controlledImage = path.join(
  repoRoot,
  "public/images/insights/controlled-publishing-test.webp",
);
const originalBlog = await fs.readFile(blogPath, "utf8");

const controlledRecord = {
  slug: "controlled-publishing-test",
  title: "Controlled Publishing Test",
  seoTitle: "Controlled Publishing Test for Criterion Homes",
  excerpt:
    "This controlled article verifies the existing Insight renderer and production build without publishing or changing the queue.",
  metaDescription:
    "A controlled Criterion Homes publishing test that verifies the existing renderer and production build without publishing the article.",
  date: "2026-12-04",
  image: "/images/insights/controlled-publishing-test.webp",
  imageAlt: "Contemporary terrace homes used for a controlled publishing test",
  cta: { label: "Contact Criterion Homes", href: "/contact" },
  body: [
    {
      heading: "What this test covers",
      paragraphs: [
        "The test uses the existing article renderer, metadata helper, sitemap generator and production build. The temporary record and image are removed after the build completes.",
      ],
    },
  ],
};

async function runBuild() {
  await new Promise((resolve, reject) => {
    const nextCli = path.join(repoRoot, "node_modules/next/dist/bin/next");
    const child = spawn(process.execPath, [nextCli, "build"], {
      cwd: repoRoot,
      stdio: "inherit",
      shell: false,
    });
    child.once("error", reject);
    child.once("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`Controlled build exited with code ${code}`)),
    );
  });
}

try {
  await fs.mkdir(path.dirname(controlledImage), { recursive: true });
  await fs.copyFile(sourceImage, controlledImage);
  await fs.writeFile(
    blogPath,
    insertBlogPost(originalBlog, controlledRecord, "controlled-build-test"),
    "utf8",
  );
  await runBuild();
} finally {
  await fs.writeFile(blogPath, originalBlog, "utf8");
  await fs.rm(controlledImage, { force: true });
}
