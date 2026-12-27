# Arena Sports

A sports TV prototype for Russian- and Kazakh-speaking viewers. Browse football, tennis and basketball, open match details, and watch a live HLS test signal from a phone or desktop.

[<img src="docs/reference/arena-1440.png" width="74%" alt="Desktop homepage with featured match and live events">](docs/reference/arena-1440.png)
[<img src="docs/reference/arena-390.png" width="21.4%" alt="Mobile homepage with sport navigation and watch button">](docs/reference/arena-390.png)

[Desktop match details](docs/reference/details-1440.png) · [Mobile match details](docs/reference/details-390.png) · [Player](src/components/Player.tsx) · [Playback tests](tests/ui.py)

## Try it locally

Use Node.js 24.12 or newer and npm. The demo runs without a provider account or an API key.

```sh
git clone https://github.com/Alfar-ABI/arena-sports.git
cd arena-sports
npm ci
npm run dev
```

Open [Русский](http://127.0.0.1:3000/ru) or [Қазақша](http://127.0.0.1:3000/kk). On the Russian homepage, select **Подробнее** for match details or **Смотреть** for playback. Press Escape to close the player. The footer switches languages.

All events share a silent, 12-second test loop. The match listings are sample data. This portfolio edition uses original vector illustrations and contains no broadcast footage or athlete photographs.

## How playback works

1. A [Next.js server component](src/app/%5Blocale%5D/page.tsx) loads a typed [catalogue](src/server/catalog.ts). The browser receives the event list and the editorial order for each row.
2. Selecting an event requests `/api/playback?event=fr-sn`. The [source resolver](src/lib/playback.ts) checks the server configuration. Invalid or missing settings for an external feed return an offline state.
3. In demo mode the [playlist](src/lib/manifest.ts) moves forward every two seconds. Five MPEG-TS segments form a ten-second window. A discontinuity marker handles the timestamp reset at the loop boundary.
4. The [player](src/components/Player.tsx) uses native HLS when available and loads HLS.js on demand elsewhere. A transient failure triggers one automatic retry after two seconds. Closing the dialog stops playlist requests and releases the player.

To try a failure state, set `ARENA_SOURCE=offline` in `.env.local` and restart the server. For an authorized public stream, use `hls` with `ARENA_HLS_URL` or `mux` with `ARENA_MUX_PLAYBACK_ID`. Set `ARENA_EVENT` to the matching event ID. See [the example settings](.env.example). The playback URL is visible to viewers. Keep ingest keys and provider credentials out of these fields.

## Verification

```sh
npm test
python -m pip install -r requirements.txt
npm run check
```

The full check requires Python and Microsoft Edge. It runs TypeScript, ESLint, Node tests, a production build, an [HTTP stream probe](tests/stream_probe.py) and Playwright. Browser tests cover 320, 390 and 1440 px widths, language switching, playback beyond the initial window, interruption, recovery and cleanup. Screenshot comparisons use the Windows Edge baselines above. Font rendering can vary by platform.

## Project scope

Built with Next.js App Router, React, TypeScript, Tailwind CSS and [HLS.js](public/hls-license.txt). This is a frontend and playback prototype. Live sports rights, production feed delivery, subscriber access and billing are outside this demo.

The public history follows the implementation milestones. Screenshots and artwork were prepared specifically for this repository.
