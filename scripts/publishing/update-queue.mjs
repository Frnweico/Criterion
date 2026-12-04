import fs from "node:fs/promises";
import path from "node:path";
import { updateQueueRow } from "./fetch-queue.mjs";

function argument(name, fallback = "") {
  const prefix = `--${name}=`;
  return process.argv.find((value) => value.startsWith(prefix))?.slice(prefix.length) ?? fallback;
}

const manifest = JSON.parse(
  await fs.readFile(path.resolve(argument("manifest", ".publishing-run.json")), "utf8"),
);
const status = argument("status");
const commit = argument("commit");
const error = argument("error");
if (!new Set(["Published", "Failed"]).has(status)) throw new Error("status must be Published or Failed");

for (const item of manifest.processed.filter((entry) => !entry.failed)) {
  const row = {
    rowNumber: item.rowNumber,
    headerMap: item.headerMap,
  };
  await updateQueueRow(
    row,
    status === "Published"
      ? {
          status,
          published_url: item.publicUrl,
          published_commit: commit,
          last_error: "",
        }
      : { status, last_error: error.slice(0, 500) },
  );
}
