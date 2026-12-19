# Seatzo

Open this folder in Antigravity. Use Node.js 24 and run these commands from the project root.

```sh
npm ci --omit=optional
npm test
npm start
```

Visit http://localhost:3000 for the stadium, /events for public bookings and /admin for owner sign-in. The server creates a local SQLite database at the project root if seatsphere.db is missing. The smoke test uses memory only.

## Project map

- frontend/public contains the 3D stadium, event pages, tickets, styles, fonts and browser libraries.
- frontend/admin-login.html is the owner sign-in page served through Express.
- backend/server.js starts Express and serves the frontend and booking APIs.
- backend/stadiums.js contains venues. backend/demo.js handles events and gate checks. backend/admin.js protects owner access.
- backend/delivery.js and backend/sender.gs handle the PDF email queue and the Apps Script template.
- The root package and lockfile serve both folders. No separate frontend server is required.

## Configuration

Copy .env.example to .env and run npm run start:env for custom settings. Set JWT_SECRET to a random private value. For Google login, set GOOGLE_CLIENT_ID and register http://localhost:3000 as an authorized JavaScript origin on the Web client. Open /admin from the verified owner’s signed-in Seatzo browser once to set a dedicated admin password. Subsequent admin logins require the owner email and that password. The owner identifier remains in backend/admin.js. Preserve seatzo_admin_credentials when migrating databases.

For Render use the repository root, Node 24, npm ci --omit=optional and npm start. Set BASE_URL to the exact HTTPS origin and DATABASE_URL to the private Neon connection string. Register that origin with Google. Preserve existing production secrets when updating. render.yaml is a template for a fresh deployment. Never commit .env, databases or generated sender code.

## Enable automatic email

1. Sign in at /admin on the deployed HTTPS site. Open Ticket email and choose Connect Gmail.
2. Copy the private code into a new private project at https://script.google.com/home/projects/create and save. The packaged sender.gs is only a template.
3. Run connectSeatzo once, approve Google permissions and check the connection in the dashboard.
4. Book with a verified Google account. Check the PDF in the inbox after the next five-minute run and compare it with My tickets.

The sender handles up to ten jobs per run subject to [Google quotas](https://developers.google.com/apps-script/guides/services/quotas). Pending jobs expire after 48 hours. Customers without a verified address can download PDFs. Event QR codes support gate checks. Stadium reservation QR codes open the account booking. No real payment processor is included.

## Existing local setup

Windows users can run start.bat. On Linux and macOS use sh start.sh. Keep seatsphere.db and its WAL files together in the root.
