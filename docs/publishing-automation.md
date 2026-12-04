# Criterion Homes publishing automation

The publishing queue is a Google Sheet and the article source remains Google Docs. The website continues to render every Insight from `src/lib/blog.ts`, and Netlify continues to deploy changes pushed to `main`.

## Safety gates

- Only rows with `Approved` or `Scheduled` status can be considered.
- A `Scheduled` row is refused until its `publish_at` time is due in `Africa/Lagos`.
- Draft, Review, Publishing, Published and Failed rows are refused.
- GitHub Actions runs as a dry run by default.
- Production publishing is allowed only from `main`, only when the manual `publish_to_main` input is selected, and only when the repository variable `ENABLE_PRODUCTION_PUBLISHING` is `true`.
- The daily cron is commented out. Do not uncomment it before owner approval.
- Workflow concurrency prevents two publishing runs from overlapping.

## Required GitHub configuration

Create a dedicated Google service account and enable the Google Drive API, Google Docs API and Google Sheets API in its Google Cloud project. Share the queue Sheet and newsletter source Docs with the service-account email. Share the approved image folder as well. The source Docs and image folder need Viewer access; the queue Sheet needs Editor access for status write-back.

Add these Actions secrets to `Frnweico/Criterion`:

- `GOOGLE_SERVICE_ACCOUNT_JSON`: the complete service-account JSON key
- `PUBLISHING_QUEUE_SHEET_ID`: the ID between `/d/` and `/edit` in the queue URL
- `PUBLISHING_QUEUE_TAB`: `Queue`

Keep the service-account JSON out of the repository. The workflow does not use a Netlify token because it preserves the existing GitHub-to-Netlify deployment flow.

After the controlled dry run is approved, add a repository variable named `ENABLE_PRODUCTION_PUBLISHING` with value `true`. Manual production publishing will then be available from `main`. Enable the daily 08:00 Lagos check separately by uncommenting the UTC cron in `.github/workflows/publish-insights.yml`:

```yaml
schedule:
  - cron: "0 7 * * *"
```

## Local verification

Run:

```text
npm run test:publishing
npm run lint:publishing
npm run build
```

The tests use a controlled in-memory Google Doc and a temporary article/image destination. They prove that a due Approved row can be prepared, Draft and future Scheduled rows are refused, duplicate slugs are blocked, and the existing renderer is not replaced.
