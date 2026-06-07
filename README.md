# Vishal's Todos · Classic (Pattern B frontend)

Static frontend that talks to a separate Express + Neon backend on Render
(instead of Vercel serverless functions).

| Layer | Where |
|---|---|
| Frontend | Vercel (this repo) |
| API | Render — [vishals-todo-api](https://github.com/vbhapkar77/vishals-todo-api) |
| Database | Neon Postgres (shared with Pattern A) |

The `API_URL` constant in `script.js` is replaced at build time with the
Render service URL before deploying.
