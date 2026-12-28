# GECH CAR EQUB — Live Car Lottery (Next.js + Tailwind, Demo)
Dark premium gold animated frontend, Telegram Mini App ready, mobile + web.
Home / detail / lucky-number picker (4,500) / 3-step checkout (telebirr, CBE Birr, COOPay mock) / My Tickets / Winners (masked phones) / Profile / Admin. EN / Amharic / Afaan Oromo.
Run: npm install && npm run dev (http://localhost:3100)
Demo only — no real payment.

## Backend integration
Set `NEXT_PUBLIC_API_URL` (and optionally `NEXT_PUBLIC_WS_URL`) in Vercel
(see `.env.example`). The app then loads lotteries/winners/stats/config,
the number board, quick-pick, orders, payments and ticket lookup from
`{NEXT_PUBLIC_API_URL}/api/v1`, with live WebSocket counter updates.
Unset/unreachable = clearly-labelled demo mode with mock data.
