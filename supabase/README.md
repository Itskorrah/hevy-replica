# The local server

A complete copy of the server on this Mac, for development. It needs no account and no container program.

```bash
brew install supabase
```

Start it with `pnpm server` from the top folder. The first time it downloads about a minute's worth of programs to `~/.supabase`. Then copy
`API_URL` and `PUBLISHABLE_KEY` from what it prints into `apps/mobile/.env.local` (see `.env.example` there) and restart the bundler.

| What | How |
| --- | --- |
| stop, keep the data | `supabase stop` |
| start over with an empty database | `supabase db reset` |
| read the mail it "sends" | http://127.0.0.1:54324 |

- `migrations/` holds one link to `replica/schema.sql`, the source of truth. Once the real server exists (Stage 5), changes become new migrations.
- `seed.sql` is made from `packages/content`. Do not edit it; `pnpm server` writes it again.
- Running without containers is still marked experimental by Supabase. If it breaks, the same project runs in Docker.
