# evlog

## What Gets Logged

Structured wide events: every event carries `service`, `timestamp`, `level`, and whatever fields you `set()`. No string formatting, no log levels encoded in message text.

## Where Logs Land in Dev

`.evlog/logs/<date>.jsonl` (NDJSON, gitignored). The drain is disabled in production — Vercel's filesystem is ephemeral — so events go to platform runtime logs only. To ship them elsewhere, pass a single drain to `createInstrumentation` in `src/lib/evlog.ts`: an Axiom, OTLP, or PostHog adapter from evlog.

## Instrumentation Owns the Logger

`src/instrumentation.ts` loads `src/lib/evlog.ts` via `defineNodeInstrumentation`, and the `register()` it exports is the authoritative `initLogger` call: it runs with the drain and then locks the logger. Any `createEvlog()` after that lock is a no-op — `configureHandler` early-returns on `isLoggerLocked()` — so a `service` or drain passed there is silently dropped. Don't call `initLogger` or wire a second instrumentation elsewhere either: `initLogger` is last-write-wins, so a second call without a drain clears it process-wide.

`captureOutput: true` turns `console.log` / `process.stdout` writes into structured `source: 'stdout'` events. Dev output is noisy by design; that is the capture working.

## Event Scopes

- `withEvlog(handler)` — request-scoped wide event. Inside it, `useLogger().set({ ... })` accumulates fields that flush as one event with status and duration.
- `log` — global, fire-and-forget. Use for startup, jobs, and anything outside a request.
