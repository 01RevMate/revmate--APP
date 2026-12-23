// Makes the 1200×630 link-preview cards in public/ (the picture Facebook,
// WhatsApp and Instagram show when a RevMate link is posted).
// Run: node scripts/og-cards.mjs   (needs Playwright's Chromium)
import { chromium } from "playwright";
import { readFileSync } from "node:fs";

const logo = readFileSync(new URL("./og-logo.png", import.meta.url)).toString("base64");

// [file, headline, line under it, chips, link shown, glow colour]
const CARDS = [
  ["og-breaking", "Breaking a car?", "One advert, every part. Paste your list and tick parts off as they sell.", ["Parts lists", "Sold tracker", "Breaker yards"], "revmate.co.uk/go/breaking", "#ea580c"],
  ["og-parts", "Sell your car parts free", "Wheels, seats, lights, spares. Buyers message you in the app.", ["Parts & spares", "No fees", "UK buyers"], "revmate.co.uk/go/parts", "#f97316"],
  ["og-showcase", "Show off your car", "Post your build. Get likes, comments and followers.", ["Photos", "Mods", "Car people"], "revmate.co.uk/go/showcase", "#ec4899"],
  ["og-groups", "Start a car group", "For your club, your make or your meet crew. Free.", ["Clubs", "Meets", "Chat"], "revmate.co.uk/go/groups", "#22c55e"],
  ["og-ev", "Every EV charger near you", "Connectors, speeds and if it's working, from other drivers.", ["Rapid chargers", "Map", "Free"], "revmate.co.uk/go/ev", "#0ea5e9"],
  ["og-fuel", "Cheapest fuel near you", "Live petrol and diesel prices, cheapest first.", ["Petrol", "Diesel", "Directions"], "revmate.co.uk/go/fuel", "#eab308"],
  ["og-marketplace", "Cars & parts for sale", "From private UK owners. Message the seller free.", ["Private sellers", "Photos & prices", "No fees"], "revmate.co.uk/marketplace", "#3b82f6"],
  ["og-cars-sale", "Cars for sale", "Private UK owners. See photos, price and mileage.", ["For sale", "Sale or swap", "Message free"], "revmate.co.uk/marketplace", "#3b82f6"],
  ["og-diagnose", "What's wrong with my car?", "A few quick questions. How urgent it is, and what to check.", ["Warning lights", "Noises", "Leaks"], "revmate.co.uk/diagnose", "#ef4444"],
  ["og-app", "The UK car app", "Buy, sell and swap cars. Show off your build.", ["Buy & sell", "Swaps", "Free"], "revmate.co.uk", "#8b5cf6"],
];

// Challenge cards (/c/<tag>). Keep in step with CHALLENGE_IDEAS in src/lib/challengeLinks.ts.
const CHALLENGES = [
  ["stancesunday", "Stance Sunday", "Show us your lowest, best-fitted stance.", "#f59e0b"],
  ["cleancarfriday", "Clean Car Friday", "Fresh wash, fresh wax. Post the shine.", "#06b6d4"],
  ["throwbackthursday", "Throwback Thursday", "Your old cars and first builds.", "#a855f7"],
  ["nightshots", "Night Shots", "Best photo of your car after dark.", "#6366f1"],
  ["firstcar", "First Car", "What was your first car? Show us.", "#22c55e"],
  ["dailydriver", "Daily Driver", "The car that does the miles. No shame.", "#3b82f6"],
  ["projectcar", "Project Car", "Half-finished, on axle stands, in bits? Post it.", "#f97316"],
  ["beforeandafter", "Before & After", "Show what you've done to it.", "#ec4899"],
  ["enginebay", "Engine Bay", "Pop the bonnet. Clean or crusty, let's see it.", "#ef4444"],
  ["sleeper", "Sleepers", "Looks standard, goes like stink.", "#64748b"],
];
for (const [tag, title, sub, glow] of CHALLENGES) {
  CARDS.push([`og-ch-${tag}`, title, sub, [`#${tag}`, "Post your car", "Free"], `revmate.co.uk/c/${tag}`, glow]);
}
CARDS.push(["og-challenge", "This week's car challenge", "Post your car with the hashtag. Best one gets shouted out.", ["Post a photo", "Win", "Free"], "revmate.co.uk", "#f59e0b"]);

const html = ([, title, sub, chips, link, glow]) => `<!doctype html><html><head><style>
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; font-family: Inter, sans-serif; color: #fff; overflow: hidden;
    background: radial-gradient(900px 600px at 100% 0%, ${glow}aa, transparent 60%),
                radial-gradient(700px 500px at 0% 100%, ${glow}33, transparent 60%), #0b0b0f; }
  .wrap { position: absolute; inset: 0; padding: 62px 80px; }
  img { height: 96px; }
  h1 { margin-top: 70px; font-size: ${title.length > 22 ? 76 : 92}px; font-weight: 800; letter-spacing: -2px; line-height: 1.02; }
  p { margin-top: 22px; font-size: 34px; color: #d4d4d8; max-width: 1000px; line-height: 1.25; }
  .chips { margin-top: 40px; display: flex; gap: 16px; }
  .chips span { padding: 14px 26px; border-radius: 999px; background: rgba(255,255,255,.1);
    border: 1px solid rgba(255,255,255,.18); font-size: 26px; font-weight: 600; }
  .link { position: absolute; right: 80px; bottom: 58px; font-size: 26px; color: #c4b5fd; font-weight: 500; }
</style></head><body><div class="wrap">
  <img src="data:image/png;base64,${logo}">
  <h1>${title}</h1><p>${sub}</p>
  <div class="chips">${chips.map((c) => `<span>${c}</span>`).join("")}</div>
  <div class="link">${link}</div>
</div></body></html>`;

const browser = await chromium.launch(
  process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {},
);
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const card of CARDS) {
  await page.setContent(html(card));
  await page.screenshot({ path: `public/${card[0]}.png` });
  console.log("made", card[0]);
}
await browser.close();
