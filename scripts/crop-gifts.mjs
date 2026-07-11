import sharp from "sharp";
import { mkdirSync } from "fs";

mkdirSync("public/gifts", { recursive: true });

// 1536x1024 image, 3 rows
// Row 1: 4 items (y:0,   h:341)
// Row 2: 3 items (y:341, h:341)
// Row 3: 4 items (y:682, h:342)

const crops = [
  // Row 1 — 4 items, each 384px wide
  { slug: "bouquet",      left: 0,    top: 0,   width: 384, height: 341 },
  { slug: "gift-box",     left: 384,  top: 0,   width: 384, height: 341 },
  { slug: "champagne",    left: 768,  top: 0,   width: 384, height: 341 },
  { slug: "music-heart",  left: 1152, top: 0,   width: 384, height: 341 },
  // Row 2 — 3 items, each 512px wide
  { slug: "cat",          left: 0,    top: 341, width: 512, height: 341 },
  { slug: "dream-car",    left: 512,  top: 341, width: 512, height: 341 },
  { slug: "bear",         left: 1024, top: 341, width: 512, height: 341 },
  // Row 3 — 4 items, each 384px wide
  { slug: "wine",         left: 0,    top: 682, width: 384, height: 342 },
  { slug: "money-rain",   left: 384,  top: 682, width: 384, height: 342 },
  { slug: "movie-ticket", left: 768,  top: 682, width: 384, height: 342 },
  { slug: "balloon",      left: 1152, top: 682, width: 384, height: 342 },
];

for (const c of crops) {
  await sharp("Подарки пнг.png")
    .extract({ left: c.left, top: c.top, width: c.width, height: c.height })
    .webp({ quality: 90 })
    .toFile(`public/gifts/${c.slug}.webp`);
  console.log(`✓ ${c.slug}.webp`);
}
console.log("Done!");
