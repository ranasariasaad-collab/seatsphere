# SeatSphere engineering handoff

Work directly in this existing SeatSphere project. Start by reading README.md and package.json. Inspect frontend and backend, run npm ci --omit=optional, npm test and npm start with Node 24. Use a disposable local database. Record the baseline before editing. Fix reproducible defects and complete the acceptance checks below.

## Priorities

1. Keep frontend/public, frontend/admin-login.html and backend separate. Preserve the single Express origin, API contracts, root npm commands, PostgreSQL support on Render and SQLite locally. Keep all existing venue data and licenses.
2. Trace both stadium and event bookings from seat selection through confirmation, My tickets, QR PDF and email. Ensure verified customers receive the correct PDF automatically after confirmation. Reuse the private Google Apps Script sender and delivery queue. Test exhausted quota, retries, duplicate callbacks, cancellations, unauthorized reads and wrong-account access with mocks. Keep downloads available when mail fails. Never send real messages during testing.
3. Protect /admin and every management API with server-side owner authorization. Verify that new public events appear automatically on /events, prices match checkout, concurrent requests cannot sell the same seat twice, and event gate scans reject duplicate entries. Keep reservation links distinct from gate passes.
4. Check mobile and desktop layouts at 360, 390, 768 and 1440 pixels. Preserve the Three.js stadium, PixiJS and Konva features, day and night lighting, sport-specific grounds, stand labels, VIP pricing and seat views. Profile stand-to-seat zoom on a throttled device before optimizing. Avoid rendering hidden layers and dispose unused GPU resources. Respect reduced motion. Keep forms keyboard accessible.
5. Keep the free hosting setup. Never expose credentials, customer records, private scripts or tokens. Never simulate a successful real charge. Leave production data untouched. Do not push or deploy without approval.

Add regression tests for each fix. Run them, update README.md and report changed files, test results, remaining manual Google setup and any unverified behavior. If a service is unavailable, explain the blocker and continue with local tests.
