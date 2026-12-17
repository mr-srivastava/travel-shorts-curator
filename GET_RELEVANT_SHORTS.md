# How Travel Curator ranks videos

The [search action](app/actions.ts) returns up to 12 videos for a destination.
It ranks candidates by relevance, title keywords, and engagement. A low model
score lowers the rank but doesn't exclude a video. For setup and sample data,
see the [README](README.md).

## From a query to a shortlist

The [search page](app/page.tsx) uses TanStack Query with the search text as
part of its cache key. It treats results as fresh for one hour. When the
server receives a request, it returns an empty list for blank input or sample
cards if `YOUTUBE_API_KEY` is missing. Live searches follow these steps.

1. **Expand the query.** The [LangChain pipeline](lib/llm/langchain.ts)
   requests ten travel searches and keeps up to ten strings in response order.
   If expansion fails, it uses the original query.
2. **Find candidates.** The action runs the first five available searches
   sequentially. It appends `#shorts`, sets `videoDuration=short`, and requests
   up to five videos per search. It deduplicates up to 25 candidates by video
   ID. These search filters don't guarantee that every result is a Short.
3. **Fetch metadata.** One video details request retrieves view counts,
   durations, and channel IDs. The action groups channel IDs into batches of
   up to 50 to fetch avatars.
4. **Collect transcripts.** The [YouTube helpers](lib/youtube.ts) use
   `youtube-transcript` to join and lowercase captions. The action runs up to
   five transcript requests at once and includes the first 1,000 characters
   per video. Missing captions leave the title and description available.
5. **Score the batch.** The model receives the original query and all unique
   candidates together. The prompt asks it to give relevant travel guides a
   high score and unrelated videos or wrong destinations a zero. The action
   matches the returned scores to video IDs.
6. **Rank the results.** The action sorts by descending final score and keeps
   the first 12. There's no minimum score.

## Ranking formula

The model contributes 70% of the score before the spam penalty. A travel
keyword in the title and strong engagement can each add up to 15%.

```text
score = (0.70 × model + 0.15 × keyword + 0.15 × engagement) × penalty
```

- **Model** uses the returned relevance score, or `0.5` for a missing score.
- **Keyword** is `1` if the lowercased title contains any substring in
  `TRAVEL_KEYWORDS` from [lib/youtube.ts](lib/youtube.ts). Otherwise it's `0`.
- **Penalty** is `0.3` if the lowercased title or description contains a
  substring in `SPAM_INDICATORS` from [app/actions.ts](app/actions.ts).
  Otherwise it's `1`. Multiple matches apply the penalty only once.

Engagement combines total views, views per day, and recency. The action
counts missing views as zero and treats uploads as at least one day old.

```text
days       = max(age in days, 1)
popularity = min(log10(views + 1) / 7, 1)
velocity   = min(log10(views / days + 1) / 5, 1)
recency    = exp(-days / 60)
engagement = 0.60 × popularity + 0.20 × velocity + 0.20 × recency
```

For example, a video with a model score of `0.8`, a keyword match, and
engagement of `0.6` scores `0.80`. A spam match reduces that to `0.24`.
Inspect `relevanceReason` on the server result for the model score, keyword
match, engagement, age, and any spam flag.

## Inference and retries

The [Hugging Face adapter](lib/llm/hf-adapter.ts) sends chat requests to
`Qwen/Qwen2.5-7B-Instruct`. The [model configuration](lib/llm/config.ts)
sets separate parameters for the two chains.

| Chain | Temperature | Maximum output tokens | Configured timeout |
| --- | ---: | ---: | ---: |
| Query expansion | 0.2 | 300 | 30 seconds |
| Batch relevance | 0 | 600 | 60 seconds |

Each chain attempts an operation up to three times when it throws, waiting
two seconds before the second attempt and four before the third. These
retries apply to inference. The YouTube search loop skips failed searches.

The parser tries plain JSON, Markdown code fences, and balanced JSON objects
or arrays embedded in text. It accepts bare arrays and objects with a
`queries` or `scores` array. An unreadable response uses the fallback for
that stage without retrying the parse through another model call.

## Troubleshoot a search

Use the server logs and the result fields to identify which stage failed.

| Symptom | What to check |
| --- | --- |
| Sample cards appear | Set `YOUTUBE_API_KEY` and restart the server. |
| Live searches return no videos | Check the key and YouTube API access. If all searches fail or an uncaught pipeline error reaches the action's error handler, the action returns an empty list. |
| Searches are slow and scores show `LLM=0.50` | Check `HF_TOKEN` and the LangChain retry logs. Missing scores also default to `0.5`. |
| A video has no avatar or transcript | The action can still rank the video. Avatar failures omit the image, and transcript failures supply empty text. |
