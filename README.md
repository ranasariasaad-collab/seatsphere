# SeatSphere – 3D stadium ticket booking
## Localhost
`npm install && npm start` → http://localhost:3000 (Node 18+). Data: `seatsphere.db` (SQLite, created automatically). OTP prints in terminal and shows on the page.
## Live (friends can book while your PC is off)
1. Push this folder to a GitHub repo.
2. Render → New → Blueprint → select repo (uses `render.yaml`: web service + Postgres).
3. Set `BASE_URL` = the URL Render gives (e.g. https://seatsphere.onrender.com). Deploy.
Env: `DATABASE_URL` (Postgres; else SQLite), `JWT_SECRET`, `BASE_URL`, `DEMO_SOLD=false` (no fake sold seats), `SMS_PROVIDER=twilio` + `TWILIO_SID|TWILIO_TOKEN|TWILIO_FROM` (OTP SMS; without it OTP login is disabled in production, email login works).
Payments are SIMULATED – integrate Razorpay/Stripe at "SIMULATED GATEWAY" in `server.js`.
Add stadiums: `stadiums.js`. Prices: `base`, `MUL` in `server.js` (VIP suites = 6x).
