# Interview Coach (IA VP+) — static PWA

This folder is the whole site. Put its contents at the root of the `interview-coach` repo and serve it with GitHub Pages (branch root). No build step runs on GitHub.

- Everything is relative (`./`), so it works under `https://<user>.github.io/interview-coach/`.
- `sw.js` must stay at the root. Every app file is versioned with `?v=BUILD`. Practice data lives in the browser (localStorage and IndexedDB) and is never sent.
- `content/` holds the interview content (questions.json, hot-topics.json). If it is missing, the bundled `sample/` is used.
- `config.json` controls tester email marking (option C). It is off while either value is empty:
  - `emailGradingAddress`: the grading inbox. It is public once deployed.
  - `inviteCodeHash`: the SHA-256 hex of the invite code, uppercased with spaces removed. Make one with `printf %s 'CODE' | tr -d ' ' | tr a-z A-Z | sha256sum`.
  - Use a long random code. The hash is public, so a short code can be guessed.
  - The sender allowlist and the grader live elsewhere, never in this repo.
