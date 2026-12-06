// Local server: `npm start` -> http://localhost:3000
const fs = require('fs');
const path = require('path');
const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2];
}
const app = require('./src/app');
const store = require('./src/store');
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n  RailCare AI running →  http://localhost:${PORT}`);
  console.log(`  Control Room        →  http://localhost:${PORT}/control.html`);
  console.log(`  Database: ${store.kind === 'postgres' ? 'Postgres (DATABASE_URL)' : 'in-memory (resets on restart)'} | Gemini: ${process.env.GEMINI_API_KEY ? 'ON' : 'off'} | SMS: ${process.env.TWILIO_ACCOUNT_SID ? 'Twilio ON' : 'simulated'}\n`);
});
