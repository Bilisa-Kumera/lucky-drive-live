# GECH CAR EQUB — Live Car Lottery (Next.js + Tailwind)
Dark premium gold animated frontend, Telegram Mini App ready, mobile + web.
Home / detail / lucky-number picker / checkout (telebirr, CBE Birr, COOPay) / My Tickets / Winners (masked phones) / Profile. EN / Amharic / Afaan Oromo.
Run: npm install && npm run dev (http://localhost:3100)

## Backend integration
Production backend https://lottery-backend-crhn.onrender.com is reached same-origin
via the /gech-api rewrite in next.config.mjs (backend sends no CORS headers).
Only real backend data is shown: no seeded winners, viewers, sold counts or
simulated buyers. While backend config demoMode is true or payment receiver
accounts are empty, winners/viewers are hidden and checkout stays closed
("sales opening soon") so no test orders pollute real data.
To open real sales in backend/admin: set receiverAccount for each payment
method, set demoMode=false, remove seeded winners/viewers, set real draw
times/stream URL. Optional Vercel overrides: NEXT_PUBLIC_API_URL,
NEXT_PUBLIC_WS_URL (CORS-enabled origin only), BACKEND_ORIGIN.
