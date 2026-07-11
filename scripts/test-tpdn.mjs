import { createWriteStream } from "fs";
import { pipeline } from "stream/promises";
import sharp from "sharp";

const urls = [
  "https://api.lorem.space/image/face?w=400&h=400",
  "https://picsum.photos/400/400?random=face1",
  "https://i.pravatar.cc/400?img=1",
];

for (const url of urls) {
  try {
    const res = await fetch(url, { redirect: "follow", headers: { "User-Agent": "Mozilla/5.0" } });
    console.log(url);
    console.log("  Status:", res.status, "| Content-Type:", res.headers.get("content-type"));
    if (res.ok && res.headers.get("content-type")?.startsWith("image/")) {
      await pipeline(res.body, createWriteStream("public/uploads/seed/_test2.jpg"));
      const m = await sharp("public/uploads/seed/_test2.jpg").metadata();
      console.log(`  → ${m.width}×${m.height}px ✓`);
    }
  } catch(e) { console.log("  Error:", e.message); }
}
