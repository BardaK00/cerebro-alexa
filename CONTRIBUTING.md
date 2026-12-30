# Contributing

## Development

The backend is in `cloudflare/`. It has no runtime dependencies; development tools are pinned in `package.json`.

```bash
cd cloudflare
npm ci
npm run check
npm run deploy:dry-run
```

Do not commit API keys, Skill IDs, Cloudflare account details, or local Wrangler state. Use `wrangler secret put GROQ_API_KEY` for the Groq key.

## Code layout

- `cloudflare/src/worker.js`: HTTP entry point
- `cloudflare/src/alexa.js`: Alexa intent handling
- `cloudflare/src/alexa-verify.js`: Alexa signature and certificate verification
- `cloudflare/src/groq.js`: Groq models, fallbacks, and conversation history
- `cloudflare/src/speech.js`: system prompt and speech cleanup
- `skill-package/`: Alexa interaction model

Keep changes focused and add tests for behavior changes.
