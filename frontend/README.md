This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Medya üretimi (Cypress videosu + ses + altyazı)

ElevenLabs API anahtarınızı `.env` içine `ELEVENLABS_API_KEY=...` olarak ekleyin.

1) Frontend’i 3000’de çalıştırın:  
   ```bash
   cd frontend
   npm run dev
   ```
2) Ayrı bir terminalde Cypress koşusunu video ve event log ile çalıştırın:  
   ```bash
   npm run cypress:run -- --spec cypress/e2e/frontend_endurance.cy.js
   ```
   Bu adım `cypress/results/events.json` ve `cypress/videos/frontend_endurance.cy.js.mp4` dosyalarını üretir.
3) Ses + altyazı + mux için:  
   ```bash
   node scripts/audio_worker.js
   ```
   Çıktı: `media_output/narrated_frontend_endurance.mp4`

İsteğe bağlı tempo ayarları (varsayılanlar daha yavaş anlatım için ayarlı):
```bash
SPEECH_STRETCH=2.0 TAIL_SILENCE_SECONDS=1.2 MIN_GAP_SECONDS=1.0 node scripts/audio_worker.js
```
