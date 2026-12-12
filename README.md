<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/d3d2a4e1-4fc4-42a7-b987-d9fbb7eebf4e

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

### Hosting va admin panel

Yopiq Vercel Blob ombori loyihaga ulanganda server avtomatik ravishda
`BLOB_READ_WRITE_TOKEN` orqali katalog va buyurtmalarni saqlaydi.

Muqobil usul sifatida Vercel loyihasida Upstash Redis bazasini Production muhitiga ulang.
Server integratsiya bergan `UPSTASH_REDIS_REST_URL` va
`UPSTASH_REDIS_REST_TOKEN` qiymatlarini o‘qiydi. `KV_REST_API_URL` va
`KV_REST_API_TOKEN` nomlari ham qo‘llanadi. Ulagach qayta deploy qiling.
`/api/health` dagi `database.connected` baza sozlanganini bildiradi.
Lokal Node.js server o‘zining SQLite bazasidan foydalanadi.

Panelni ochish uchun do‘kon sarlavhasini ketma-ket besh marta bosing.
Kirish kodini almashtirish uchun serverda `ADMIN_PASSWORD` o‘rnating.
