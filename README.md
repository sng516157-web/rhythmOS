# RhythmOS

Life is not a timetable to manage. It is a rhythm to compose.

RhythmOS is an AI-assisted productivity MVP for short-term user testing. You describe what matters in ordinary language, receive a small sequence of **notes** and **rests**, move through one note at a time, then leave a short **reflection**. There are no accounts, lists-as-dashboards, or calendars — only a composed daily rhythm stored in your browser.

**Research question this MVP is meant to test:** after several days, do people prefer moving through a composed rhythm over managing a conventional to-do list?

## Stack

- Next.js (App Router) + React + TypeScript
- Tailwind CSS
- DeepSeek Chat Completions for rhythm generation
- Browser `localStorage` for all personal data
- Zod for request/response validation
- Vitest for core logic tests
- Deployable on Vercel

## Local development

```bash
npm install
cp .env.example .env.local
# Add your DeepSeek key to .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment

| Variable | Where | Purpose |
| --- | --- | --- |
| `DEEPSEEK_API_KEY` | Server only (`.env.local` / Vercel env) | Authenticates DeepSeek API calls |
| `DEEPSEEK_MODEL` | Server only (optional) | Override default chat model id |
| `DEEPSEEK_BASE_URL` | Server only (optional) | Override DeepSeek chat completions URL |
| `RHYTHMOS_AI_RELAY_URL` | Server only (optional) | Forward generate/lookback JSON to another RhythmOS deploy |
| `DATABASE_URL` | Server only (optional) | Neon Postgres for the soft waiting list |

Never put the key in client code (`NEXT_PUBLIC_*` must not carry secrets). Generation goes through `POST /api/rhythm/generate`; look-back through `POST /api/rhythm/lookback`. Waiting list joins go through `POST /api/waitlist` (requires `DATABASE_URL` + `scripts/waitlist.sql`).

### DeepSeek

1. Create an API key in the [DeepSeek platform](https://platform.deepseek.com/).
2. Set `DEEPSEEK_API_KEY` in `.env.local`.
3. Restart `npm run dev` after changing env vars (Next.js only loads them at startup).
4. The server uses `deepseek-v4-flash` by default with JSON mode, then validates with Zod. One repair attempt runs if the first payload is invalid. Override with `DEEPSEEK_MODEL` if needed (e.g. `deepseek-v4-pro`).

Optional: set `RHYTHMOS_AI_RELAY_URL` to the **full** generate URL of another RhythmOS deploy if you want local requests forwarded. The relay host must have its own `DEEPSEEK_API_KEY`. Treat the relay URL as part of your trust boundary.
## Scripts

```bash
npm run dev        # development server
npm run build      # production build
npm start          # serve production build
npm run lint       # ESLint
npm run typecheck  # TypeScript
npm test           # Vitest
```

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the project in Vercel.
3. Add `DEEPSEEK_API_KEY` as a project environment variable (Production / Preview).
4. Deploy. Auth is not required. For the soft waiting list, add Neon (`DATABASE_URL`) and run `scripts/waitlist.sql` once.
5. Optional: set local `RHYTHMOS_AI_RELAY_URL` to this deploy’s `/api/rhythm/generate` URL if you want a relay. Keep `DEEPSEEK_API_KEY` on the Vercel project — never in the browser.

```bash
npx vercel
```

## Privacy & local storage

- Rhythm history, reflections, projects, focus, corrections, and settings live in **this browser’s** `localStorage`.
- The **Living Score** (musical bars for each day) is **derived locally** from that history and played with the Web Audio API in the browser — never uploaded.
- Clearing site data or using **Settings → Erase everything** deletes them (and removes the score with the history).
- When you compose or adjust a rhythm, or when Looking back runs, the Next.js API sends your capture/adjustment text (and for look-back, yesterday’s note titles plus any linked reflection fields) to DeepSeek along with recent reflections, remembered preferences, and (when set) project names and focus. Living Score audio is never uploaded.
- Optional `RHYTHMOS_AI_RELAY_URL` forwards that same JSON to another RhythmOS server you control — see Environment. There are **no accounts** and **no cross-device sync** in this MVP.
- The optional waiting list stores your email in **Neon Postgres** when you join — separate from DeepSeek and Living Score.

## Living Score

Completed rhythms leave a quiet artifact behind: each day becomes a **bar**, and days together form a **composition**.

- **During execute:** a subtle “Today’s bar” grows as you complete notes and rests. **Preview today’s phrase** plays only when you ask.
- **After the day:** reflection shows the finished bar without blocking skip/save.
- **Score** in the nav opens the week view: select a day, play that bar, or play the week.
- Mapping is deterministic from day data: **durationMinutes** → beat length; phrases (runs between rests) get a **planned arch** around time-of-day center with title bias, duration-aware steps, anti-drone, and **cadences toward home**. Fallback: completion gaps. Playback: warm triangle + quiet partial with pluck/held articulation. Visual: [VexFlow](https://github.com/vexflow/vexflow) treble staff.
- A fuller bar does **not** mean a better day — sparse days are complete representations.

### Manual test

1. Begin a rhythm, complete a note and a rest, preview today’s phrase.
2. End the day → see the bar on reflection → open Living Score.
3. Play the day and the week; Stop mid-playback.
4. From History, **View this bar**.
5. Erase all data — score empty with history.

## MVP limitations

- Single-device, short-term testing (about 1–2 weeks)
- No notifications, calendar, or teams. Lightweight named **projects** and an optional **2-week focus** horizon shape daily composition — still no boards or project hierarchy.
- AI quality depends on DeepSeek availability and the model
- History size is capped for practicality; older items fall off
- Living Score is interpretive, not a measurement of productivity; it is not professional composition

## Product philosophy

Users should feel they are composing a day, not managing a backlog. AI suggestions are hypotheses (“It sounds like…”, “Does this feel right?”), never facts. Corrections stay lightweight: edit notes, reorder with buttons, regenerate, or describe a change in natural language. The Living Score is what remains after movement — reflective, not competitive.
