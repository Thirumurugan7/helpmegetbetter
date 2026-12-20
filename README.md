# help me get better

Ask friends how you can get better. They answer anonymously, only you see the answers. No sign-up.

## Stack

- Next.js (App Router), mobile first
- Neon Postgres (`DATABASE_URL`); tables are created on first request
- Deploys on Vercel

## Run locally

```bash
npm install
echo "DATABASE_URL=postgres://..." > .env.local
npm run dev
```

## How it works

- `/` : type your name, get your link. The browser keeps a private cookie, so you are the owner of that link on that phone.
- `/<name>` : friends see one question at a time and answer anonymously. You (the owner) see your answers instead, with a Share link button.
- `/<name>/questions` : edit, reorder, add or delete your questions.
- `/<name>/story` : the Instagram story image. `/<name>/opengraph-image` : the WhatsApp/X link preview.
