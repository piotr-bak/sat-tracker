# DRADIS - Satellite tracker

Have you ever wondered how a satellite tracker works? Me too - and so I decided to build one.

It shows every active satellite (about 16,700 right now) moving over a 3D globe, with positions computed live in your browser.
Heavy computation is done off the main thread, binary data then is passed to Deck.gl.

**Live demo:** https://dradis.piotrbak.com

## Status

> 🪏 **Work in progress.** This is a demo I work on whenever I have a moment to spare. Expect rough edges and a README that sometimes lags behind the code. Current progress is listed in the table below.

| Area                                                              | State                                     |
| ----------------------------------------------------------------- | ----------------------------------------- |
| Daily data refresh (CelesTrak → validation → Vercel Blob)         | ✅ built, scheduled runs fire as intended |
| Web worker: load data, SGP4 propagation, position frames          | ✅ built                                  |
| Globe with satellites (MapLibre + deck.gl)                        | ✅ rendering                              |
| Picking a satellite, details panel, orbit path                    | 🪏 currently on the plate                 |
| Unit tests for the loader and propagation                         | 🚧 next                                   |
| Time controls, constellation filters                              | 📋 planned                                |
| Offline cache (IndexedDB), data-age indicator                     | 💡 ideas                                  |
| Split satellites across several workers, if profiling asks for it | 💡 ideas                                  |

## Architecture

```mermaid
flowchart LR
    CT["CelesTrak<br/>orbital data (OMM)"] -->|"once a day"| Cron["Vercel Cron<br/>route handler"]
    Cron -->|"validate + integrity gate"| Blob[("Vercel Blob<br/>snapshot.json")]

    subgraph Browser
        direction LR
        Main["Main thread<br/>React + deck.gl + MapLibre"]
        Worker["Web Worker<br/>satellite.js (SGP4)"]
        Main -->|"tick(time)"| Worker
        Worker -->|"positions as Float32Array<br/>(transferred, not copied)"| Main
    end

    Blob -->|"fetched once per visit"| Worker
```

### 1. Data pipeline (server)

Satellite positions are computed from orbital elements that CelesTrak publishes. They only change a few times a day and CelesTrak kindly asks users to download them no more than once per update. The pipeline is built around that:

- **One caller.** A Vercel Cron job hits a route handler once a day - and that is the only thing that ever talks to CelesTrak. One visitor or a thousand cost CelesTrak exactly the same.
- **OMM instead of TLE.** The classic TLE format has a 5-digit catalog number field that ran out in 2026, so new objects no longer fit. OMM (here as CSV) doesn't have that problem.
- **Bad rows don't break the day.** Every row is validated with zod. Invalid rows are dropped and counted instead of failing the whole file.
- **Integrity gate.** A minimum row count and a maximum share of dropped rows must pass before anything is written - so a bad day upstream will not overwrite (still good) data from yesterday.
- **One file, served from a CDN.** The result is a single JSON snapshot in Vercel Blob. Browsers reach it through a tiny `/api/snapshot` route that redirects to the Blob CDN, so the multi-megabyte download never goes through a serverless function.

### 2. Computation (browser): why a Web Worker - and why only one

Every frame needs around 16,700 SGP4 propagations (orbital elements in - position at time _t_ out) plus coordinate conversions. On the main thread that would make the map stutter. That's why the heavy work lives in a worker:

- **One worker does all of it:** fetch the snapshot, validate it, build the satellite records once, then turn a timestamp into positions on every tick.
- **Zero-copy output.** The result is one flat `Float32Array` of `[longitude, latitude, altitude]` per satellite, plus a visibility mask. The buffers are _transferred_ to the main thread: ownership moves, nothing is copied.
- **One worker, not a pipeline** (fetch → parse → compute). The stages run in sequence and mostly once, so there's nothing to parallelize. Parsed objects can only be copied between workers, and copying them at every hand-off costs more than it saves.
- **The main thread owns the clock.** A `requestAnimationFrame` loop sends a tick about 10 times per second, and only when the previous frame has come back. A slow computation can't pile up a queue, and background tabs simply pause.
- **Typed protocol.** Messages between the threads are discriminated unions handled with switches. The worker itself is a small state machine (`idle → loading → ready | failed`).

### 3. Rendering

MapLibre draws the globe and deck.gl draws the satellites on top, through one interleaved overlay. Positions travel from the worker to deck.gl as binary attributes so there are no per-satellite JavaScript objects. The goal is to keep this high-frequency data out of heavy React re-renders.

## Tech stack

- **App:** Next.js 16 (App Router, Cache Components, React Compiler), React 19, TypeScript (strict)
- **Map:** MapLibre GL (globe projection) via `@vis.gl/react-maplibre`, deck.gl
- **Orbits:** satellite.js (SGP4), pinned to 6.0.2
- **Data:** zod, Papa Parse
- **Infra:** Vercel (hosting, Cron, Blob), pnpm

## Engineering approach

- **Validate at the boundaries, trust inside.** Outside data stays `unknown` until a schema has parsed it.
- **Errors are values.** Expected failures return a `Result` instead of throwing.
- **Explicit limits.** Row counts, timeouts and ratios are named constants, and each has a test-worthy boundary.
- **Typed messages, exhaustive switches.** A new message type that isn't handled is a compile error.
- **A personal style guide** inspired by TigerBeetle's [Tiger Style](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/TIGER_STYLE.md) keeps these habits consistent.

## Things I ran into

- **satellite.js 7.x and bundlers.** From 7.0 the package root also pulls in its WASM bulk-propagation runtime, which imports Node-only modules. Webpack fails on it and Turbopack builds hang. I only need the plain JavaScript propagation, so I pinned 6.0.2. The WASM API is something to revisit if profiling ever asks for it.

## Run it locally

Requirements: a recent Node, pnpm and a linked Vercel project (for the Blob credentials).

```bash
pnpm install
vercel env pull .env.local   # Blob credentials
pnpm dev
```

| Variable             | Purpose                                                  |
| -------------------- | -------------------------------------------------------- |
| `CRON_SECRET`        | Protects the refresh route (`Authorization: Bearer ...`) |
| `CELESTRAK_BASE_URL` | `https://celestrak.org/NORAD/elements/gp.php`            |

A small etiquette note: CelesTrak enforces one download per data update (about every 2 hours) and blocks IPs that hammer it, so please don't hammer it (call the refresh route in a loop, etc.).

## Credits

- Orbital data: [CelesTrak](https://celestrak.org)
- Orbit math: [satellite.js](https://github.com/shashwatak/satellite-js)
- Rendering: [deck.gl](https://deck.gl) and [MapLibre](https://maplibre.org)
- Basemap imagery: EOX

## Lastly... What's with the name?

It comes from *Battlestar Galactica* - the best sci-fi show ever made, obviously. In the show, [DRADIS](https://galactica.fandom.com/wiki/DRADIS) (Direction, Range, and Distance) is the sensor system used to track everything from incoming ordnance to celestial bodies, which felt fitting for watching ~16,700 metal specks orbit Earth.
