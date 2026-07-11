/**
 * Local dev bot poller — runs every 30 seconds hitting /api/cron/bots
 * Usage: node scripts/run-bots-dev.mjs
 */

const BASE_URL = process.env.APP_URL ?? "http://localhost:3000";
const SECRET = process.env.CRON_SECRET ?? "dev";

async function tick() {
  try {
    const res = await fetch(`${BASE_URL}/api/cron/bots`, {
      headers: { Authorization: `Bearer ${SECRET}` },
    });
    const data = await res.json();
    if (data.processed > 0 || data.failed > 0) {
      console.log(`[bots] ${new Date().toLocaleTimeString()} — processed: ${data.processed}, failed: ${data.failed ?? 0}`);
    }
  } catch (e) {
    console.error(`[bots] fetch error:`, e.message);
  }
}

const INTERVAL = process.env.BOT_FAST_REPLY === "1" ? 5_000 : 30_000;
console.log(`Bot poller started — polling every ${INTERVAL / 1000}s`);
// Wait for Next.js to boot before first poll
setTimeout(() => { tick(); setInterval(tick, INTERVAL); }, 8_000);
