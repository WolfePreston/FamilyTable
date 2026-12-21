# Family Table

Mobile-first frontend framework for a private, noindex recipe library. It currently reads the two cookbook JSON databases directly from `recipies_database/` and stores likes/recents in the visitor's browser.

The loader deduplicates imported records by their recipe ID. The current source files contain 660 Sunflower records but 464 unique IDs, plus 116 unique handwritten records, so the app displays 580 unique recipes.

## Run locally

Requires Node.js 18+ and npm:

```bash
npm install
npm run dev
```

## Included in this frontend

- Universal fuzzy search across both JSON cookbook files, with title matches ranked above ingredients, tags, and book names.
- Horizontally scrolling cookbook selectors and a type / `verify` note filter.
- Local likes and recently opened recipes.
- A Most popular tab ranked by recipe likes.
- Transcription-first recipe detail view with ingredients, yield when present, instructions, and flagged notes.
- Original scan tab with the exact source/PDF page mapping ready for a future PDF viewer.
- Suggestion modal automatically attached to the recipe currently being viewed, including optional dish photo input.
- Optional Google sign-in prompt for suggestion identity; anonymous temporary name/email is also supported by the form.
- `noindex, nofollow` metadata in `index.html`.

## Auth and owner area recommendation

Do not protect owner access only in this frontend. When the managed sign-in/backend is added:

1. Configure the owner allowlist on the server with the actual admin email(s). No admin email was provided in the brief, so the allowlist is intentionally not hard-coded here.
2. Accept Google or email/password identities from the managed auth provider.
3. Check the verified email against the allowlist on every owner API request and return `403` for everyone else.
4. Keep visitor suggestions in a pending queue keyed by recipe ID and authenticated user ID (or temporary contact details), with photos private until manually approved and added in an update.
5. Serve PDF scans through a protected/static asset route and use `pdf_page` when present, otherwise `page`.

The current scan panel shows the future asset contract (`/scans/{source}#page={page}`) rather than pretending the PDFs are present. The two JSON files are available, but no scanned PDFs were included.

The current like counts are browser-local because this is a frontend-only scaffold. For shared popularity across visitors, replace the local like handlers with a backend endpoint that records one like per user/session and returns aggregate counts.
