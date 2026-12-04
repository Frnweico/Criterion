import {
  ELIGIBLE_STATUSES,
  PUBLISHING_TIME_ZONE,
  QUEUE_HEADERS,
  requiredEnvironment,
} from "./config.mjs";
import { googleFetch } from "./google-auth.mjs";

const SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets";

function columnLetter(index) {
  let value = index + 1;
  let output = "";
  while (value > 0) {
    value -= 1;
    output = String.fromCharCode(65 + (value % 26)) + output;
    value = Math.floor(value / 26);
  }
  return output;
}

export function parseLagosDateTime(value) {
  const text = String(value || "").trim();
  const local = text.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/,
  );
  if (local) {
    const [, year, month, day, hour = "00", minute = "00", second = "00"] = local;
    const timestamp = Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour) - 1,
      Number(minute),
      Number(second),
    );
    const parsed = new Date(timestamp);
    if (Number.isNaN(parsed.valueOf())) throw new Error(`Invalid publish_at: ${text}`);
    return parsed;
  }

  const parsed = new Date(text);
  if (Number.isNaN(parsed.valueOf())) throw new Error(`Invalid publish_at: ${text}`);
  return parsed;
}

export function parseQueueValues(values) {
  const headerRowIndex = values.findIndex((row) => row.includes("article_id"));
  if (headerRowIndex === -1) throw new Error("Queue header row was not found");
  const header = values[headerRowIndex];
  const firstColumnIndex = header.indexOf("article_id");
  const observed = header.slice(firstColumnIndex, firstColumnIndex + QUEUE_HEADERS.length);
  if (JSON.stringify(observed) !== JSON.stringify(QUEUE_HEADERS)) {
    throw new Error(`Queue headers must match exactly: ${QUEUE_HEADERS.join(", ")}`);
  }

  return values
    .slice(headerRowIndex + 1)
    .map((row, offset) => {
      const cells = row.slice(firstColumnIndex, firstColumnIndex + QUEUE_HEADERS.length);
      const record = Object.fromEntries(
        QUEUE_HEADERS.map((name, index) => [name, String(cells[index] ?? "").trim()]),
      );
      return {
        ...record,
        rowNumber: headerRowIndex + offset + 2,
        firstColumnIndex,
        headerMap: Object.fromEntries(
          QUEUE_HEADERS.map((name, index) => [name, firstColumnIndex + index]),
        ),
      };
    })
    .filter((row) => row.article_id);
}

export function assessQueueRow(row, now = new Date()) {
  if (!ELIGIBLE_STATUSES.has(row.status)) {
    return { accepted: false, reason: `status ${row.status || "is blank"} is not eligible` };
  }
  let publishAt;
  try {
    publishAt = parseLagosDateTime(row.publish_at);
  } catch (error) {
    return { accepted: false, reason: error.message };
  }
  if (publishAt > now) {
    return { accepted: false, reason: `publish_at is in the future (${PUBLISHING_TIME_ZONE})` };
  }
  return { accepted: true, publishAt };
}

export function selectDueRows(rows, { now = new Date(), articleId } = {}) {
  return rows.map((row) => {
    if (articleId && row.article_id !== articleId) {
      return { row, accepted: false, reason: "not selected by article_id" };
    }
    return { row, ...assessQueueRow(row, now) };
  });
}

export async function fetchQueueRows() {
  const spreadsheetId = requiredEnvironment("PUBLISHING_QUEUE_SHEET_ID");
  const tab = process.env.PUBLISHING_QUEUE_TAB?.trim() || "Queue";
  const range = encodeURIComponent(`'${tab.replaceAll("'", "''")}'!A1:Z500`);
  const response = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}`,
    {},
    [SHEETS_SCOPE],
  );
  const body = await response.json();
  return parseQueueValues(body.values || []);
}

export async function updateQueueRow(row, changes) {
  const spreadsheetId = requiredEnvironment("PUBLISHING_QUEUE_SHEET_ID");
  const tab = process.env.PUBLISHING_QUEUE_TAB?.trim() || "Queue";
  const data = Object.entries(changes).map(([name, value]) => {
    if (!(name in row.headerMap)) throw new Error(`Unknown queue column: ${name}`);
    const column = columnLetter(row.headerMap[name]);
    return {
      range: `'${tab.replaceAll("'", "''")}'!${column}${row.rowNumber}`,
      values: [[String(value ?? "")]],
    };
  });
  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ valueInputOption: "RAW", data }),
    },
    [SHEETS_SCOPE],
  );
}
