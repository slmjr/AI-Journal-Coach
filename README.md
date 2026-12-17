# AI Journal Coach

AI Journal Coach is a self-contained, browser-based journal with optional AI reflections. The complete app lives in [`index.html`](index.html): there is no build step, package installation, server, or required account for ordinary local journaling.

**[Use it online](https://slmjr.github.io/AI-Journal-Coach/)** · **[Download the single HTML file](https://github.com/slmjr/AI-Journal-Coach/releases/latest/download/index.html)**

![AI Journal Coach with a writing prompt, a fictional draft, a calendar and follow-up steps](docs/screenshot.png)

*Illustrated with fictional entries. A new journal opens on a blank page.*

## Features

- Start with a blank page or a daily prompt. Choose **Focus** to hide distractions.
- Try **Reflect** for a guided follow-up question based on the mood you choose. No API or sign-in needed.
- Pick an earlier date from the calendar, give an entry a title, or add a small next step. Mark it complete when you’re ready.
- Find favorites, open steps and reflections in **History**. **Insights** shows writing days, check-ins and steps over 7, 30 or 90 days. Choose a highlighted day to read its entries.
- Request an optional coaching-style reflection with a configurable response length and tone.
- Record a mood, track a writing streak, search history, and edit or delete saved entries.
- Keep an in-progress draft, date, title, mood and next step in this browser.
- Switch between light and dark themes and use built-in keyboard shortcuts.
- Import and export journal backups as JSON, including all entries, recent entries, or individual entries.
- Choose how much earlier journal history may be included in a reflection request.

## AI provider choices

The Settings panel supports three direct API options:

| Provider | Configuration |
| --- | --- |
| Venice.ai | A Venice API key and either its provider default or a selected model |
| OpenAI | An OpenAI Platform API key and a Chat Completions model name |
| Custom compatible service | An OpenAI-compatible Chat Completions endpoint, model name, and an API key if the service requires one |

OpenAI API usage is billed separately from any ChatGPT plan or subscription. Provider availability, model access, rate limits, billing, and browser-request support depend on the provider and your account.

Release preparation included JavaScript syntax checks and an end-to-end reflection test against a local mock Chat Completions provider. It did not send requests to live Venice or OpenAI accounts. Direct requests from a browser also depend on the chosen service allowing them through its CORS policy.

## Context depth

For each reflection, you can share only the current entry or select up to 5, 15, 30, 50, 100, 250, or all saved entries as earlier context. A separate character cap of 20,000 to 400,000 limits the history sent. The app previews how many full entries fit; when the cap is reached it prioritizes the most recent eligible entries and sends the included history in chronological order.

New journals default to the current entry only. **Reflect** opens options, not a network request. Even if your context preference allows history, **Include earlier journal entries** starts unchecked each time. Expand **Preview exact messages** to see the destination, instructions and journal text. Titles, next steps and previous AI replies are not included.

**Save & send** saves your entry locally before requesting feedback. **Send for reflection** works on an existing entry with no feedback. If the request fails, open the saved entry in History and choose Reflect to retry. The optional Venice **Fetch Models** button requests a model list using your key, not your writing.

## Privacy and API keys

Journal entries, drafts, and settings are stored in this browser's local storage. This project has no application server for receiving that data. Clearing browser/site data, using private-browsing mode, changing browser profiles, or opening the file under a different browser origin may make saved data unavailable, so export backups regularly.

API keys are session-only by default and are kept in browser session storage. If **Remember API keys on this device** is enabled, the keys are placed in local storage instead. Browser storage is not a secure secret vault: scripts running in the same browser context and anyone with access to the browser profile may be able to retrieve it. Use a dedicated, revocable key with a strict spending limit, do not enable remembered keys on a shared device, and remove keys when they are no longer needed.

Exported journal files contain private writing and may contain saved AI feedback. They are not encrypted by the app; store and share them accordingly.

## Run it

1. Download `index.html`.
2. Open it in a modern browser by double-clicking it or using the browser's **Open File** command.
3. Start writing and choose **Save entry** for local journaling. Ctrl/Cmd+S saves locally. Ctrl/Cmd+Enter opens the reflection options.
4. For optional AI feedback, open **Settings → AI coach**, choose a provider and enter the required configuration.

No build or installation is needed. If a browser or provider blocks API calls from a local file, the journaling, local history, and backup features can still be used without AI.

## Backups and moving data

Use **Settings → Your data → Export all** to create a JSON backup before clearing browser data or moving to another browser or computer. Import that JSON file in the destination copy of the app. Preview the count before confirming a merge. Entries with matching IDs are skipped. JSON includes saved writing, moods, titles, follow-ups and reflections. It excludes your current draft, settings and API keys.

The app reads earlier v2 entries and plain-text drafts. If you see a storage warning, copy any unsaved writing before reloading. Keep only one editing tab open.

## Optional support

Every feature remains free. If you would like to support maintenance, the app includes an optional [Ko-fi page](https://ko-fi.com/smjp53096) and EVM, Bitcoin, and Solana donation addresses under **Settings → Support**. Donations do not unlock features or change the license. Verify the network and full address in your wallet before any cryptocurrency transfer.

## Important note

AI reflections can be incomplete or wrong and are not medical, mental-health, legal, or emergency advice. Use your judgment and seek qualified or emergency support when appropriate.

## How it was built

Built by one developer in Japan, working with AI coding assistants (OpenAI Codex and Grok Bot agents). The ideas, scope and review are mine; the assistants wrote most of the code. It is plain HTML, CSS and JavaScript in the browser, with no backend, no account and no analytics, so everything stays on your device unless you choose to send an AI request or export a file.

## Development

Run `node scripts/build.mjs` to assemble the HTML template, CSS, JavaScript and [prompt illustration](docs/artwork.md) into `index.html`. Run `node scripts/check.mjs` for the dependency-free checks. No installation is required to build or use the journal.

An optional `node scripts/browser-check.cjs` suite needs Playwright and local Chrome (or set `JOURNAL_BROWSER` to another installed Chromium channel). It uses a fresh browser profile, fictional entries and mocked network requests only.

## License

Released under the [MIT License](LICENSE).
