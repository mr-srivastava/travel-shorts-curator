# Travel Curator

Search for a destination, preview short YouTube videos, and export your
selection as JSON. You can try the interface with sample data before you
configure live search.

## Run locally

The project uses Next.js, React, and Tailwind CSS. The verified development
setup uses Node.js 24 and pnpm 12. Run these commands from the project root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open <http://localhost:3000> and search for a destination such as Kyoto.
With no `YOUTUBE_API_KEY`, the app returns sample cards. Use them to test
selection and export. Their placeholder IDs won't play real videos.

## Enable live search

Create or edit `.env.local` in the project root. Set these server-side values
and restart the development server. Keep this file out of version control.

```dotenv
YOUTUBE_API_KEY=your_youtube_data_api_key
HF_TOKEN=your_hugging_face_token
```

- **YouTube Data API** — Use a key with access to the YouTube Data API v3.
  An invalid key can produce empty results. Remove the key to use sample data.
- **Hugging Face** — Use a token with inference access for query expansion
  and relevance scoring. Without it, the app retries inference, searches
  YouTube with the original query, and uses a neutral model score.

See [How Travel Curator ranks videos](GET_RELEVANT_SHORTS.md) for the search
steps, ranking formula, and troubleshooting guidance.

## Export a selection

Select individual cards or choose **Select All**. Choose **Copy** to put JSON
on your clipboard or **Download JSON** to save the same data as
`travel-videos-export-YYYY-MM-DD.json`. Export before submitting another
search because each search clears the selection.

The JSON array follows the order of the results. This example shows one
selected video.

```json
[
  {
    "videoId": "example1234",
    "url": "https://i.ytimg.com/vi/example1234/hqdefault.jpg",
    "duration": 50,
    "views": "705K Views",
    "title": "A day in Kyoto",
    "channelInfo": {
      "url": null,
      "navigation": null,
      "userName": "Kyoto Walks"
    }
  }
]
```

The top-level `url` points to the thumbnail. Use `videoId` to construct a
watch link such as `https://www.youtube.com/shorts/example1234`.
`duration` is in seconds and defaults to `0`. The app formats `views` for
display and exports `"0 Views"` when the count is missing. The nested
`channelInfo.url` holds the channel avatar URL when available.

## Check a change

Run the checks from the project root. The production build includes a
TypeScript check and fetches Google Fonts.

| Command | Purpose |
| --- | --- |
| `pnpm lint` | Check the source with ESLint. |
| `pnpm exec tsc --noEmit` | Check types without building the app. |
| `pnpm build` | Build the production app. |
| `pnpm start` | Serve the completed production build. |

For a quick manual check, select two sample cards, copy the JSON, and
download it. Verify both outputs contain the same two records in the same
order. Submit a new search and confirm the selection clears.
