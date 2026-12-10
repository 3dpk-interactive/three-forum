# Three.js community mirror

A read-only React/Vite mirror of the public Three.js Discourse forum, with server-side AI text scoring for topics and posts.

## Pagination and filters

- The Latest page requests 40 topics per Discourse page and follows the `more_topics_url` page pointer returned by Discourse.
- An `IntersectionObserver` loads the next page before the user reaches the bottom of the list.
- Category and AI tolerance filters are applied together. The Latest page keeps fetching until at least 40 topics pass the active filters, or Discourse has no more pages. Disabling every category intentionally stops automatic fill.
- Topic pages load additional post IDs from Discourse's `post_stream.stream` in batches as the user scrolls. Newly fetched posts are AI-scored and persisted before being returned to the browser.
- AI scores are stored in `aiDetectionScores.json` in the server process working directory. Failed detector calls are not marked as scanned, so a later request can retry them.

## Run

Install frontend dependencies in the project root and server dependencies in `server/`:

```sh
npm install
cd server && npm install
```

Copy the root `.env.example` to `server/.env`, start the API with `npm run dev` from `server/`, then start Vite with `npm run dev` from the project root.

The AI detector is expected to expose `POST /api/analyze` and accept `{ "text": "..." }`. By default it uses `http://localhost:8000`; configure `AI_DETECTOR_URL` if your detector is hosted elsewhere.

The mirror deliberately exposes no write routes to Discourse.
