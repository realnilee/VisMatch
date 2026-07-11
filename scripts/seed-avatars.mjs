import { PrismaClient } from "@prisma/client";
import { createWriteStream, mkdirSync } from "fs";
import { pipeline } from "stream/promises";
import path from "path";
import sharp from "sharp";

const db = new PrismaClient();
mkdirSync("public/uploads/seed", { recursive: true });

const API_KEY = "k30tmSmN5xpGbzErVco0SATdI4YVu2HweEXVFgWpNrtoVAXsAlzn5Dt9";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function searchPexels(query, perPage = 80, page = 1) {
  const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=${perPage}&page=${page}&orientation=portrait`;
  const res = await fetch(url, { headers: { Authorization: API_KEY } });
  if (!res.ok) throw new Error(`Pexels API ${res.status}: ${await res.text()}`);
  return res.json();
}

async function download(url, dest, retries = 3) {
  for (let i = 1; i <= retries; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "VisMatch/1.0" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await pipeline(res.body, createWriteStream(dest));
      return;
    } catch (e) {
      if (i === retries) throw e;
      await sleep(600 * i);
    }
  }
}

// Crop top 65% of image — looks like a "closer shot" of the same person
async function makeCrop(srcPath, destPath) {
  const meta = await sharp(srcPath).metadata();
  const cropH = Math.floor(meta.height * 0.65);
  await sharp(srcPath)
    .extract({ left: 0, top: 0, width: meta.width, height: cropH })
    .toFile(destPath);
}

async function main() {
  // ── Fetch photo lists from Pexels ────────────────────────────────────────────
  console.log("Fetching Pexels photo catalog…");

  // Women: two different queries to get more variety
  const [wRes1, wRes2] = await Promise.all([
    searchPexels("young woman portrait headshot", 80, 1),
    searchPexels("woman face smiling portrait", 80, 2),
  ]);
  const womanPhotos = [
    ...wRes1.photos.map((p) => p.src.large),   // ~940px wide
    ...wRes2.photos.map((p) => p.src.large),
  ];

  // Men: two different queries
  const [mRes1, mRes2] = await Promise.all([
    searchPexels("young man portrait headshot", 80, 1),
    searchPexels("man face smiling portrait", 80, 2),
  ]);
  const manPhotos = [
    ...mRes1.photos.map((p) => p.src.large),
    ...mRes2.photos.map((p) => p.src.large),
  ];

  console.log(`Got ${womanPhotos.length} woman photos + ${manPhotos.length} man photos`);

  // ── Clear old seed photos ────────────────────────────────────────────────────
  const bulkUsers = await db.user.findMany({
    where: { email: { endsWith: "@bulk.vm" } },
    select: { id: true },
  });
  const bulkIds = bulkUsers.map((u) => u.id);
  await db.photo.deleteMany({ where: { userId: { in: bulkIds } } });
  console.log(`Cleared old photos for ${bulkIds.length} users`);

  const profiles = await db.profile.findMany({
    where: { userId: { in: bulkIds } },
    select: { userId: true, gender: true },
    orderBy: { createdAt: "asc" },
  });

  const women = profiles.filter((p) => p.gender === "Женский");
  const men   = profiles.filter((p) => p.gender === "Мужской");
  console.log(`${women.length} women, ${men.length} men — 2 photos each`);

  let ok = 0, fail = 0;

  // ── Women ───────────────────────────────────────────────────────────────────
  for (let i = 0; i < women.length; i++) {
    const uid = women[i].userId;
    const url1 = womanPhotos[i % womanPhotos.length];

    try {
      const f1 = `w_${i}_a.jpg`;
      const f2 = `w_${i}_b.jpg`;
      const dest1 = path.join("public","uploads","seed", f1);
      const dest2 = path.join("public","uploads","seed", f2);

      await download(url1, dest1);
      await makeCrop(dest1, dest2);   // second photo = cropped version of same image
      await sleep(80);

      const p1 = `/uploads/seed/${f1}`, p2 = `/uploads/seed/${f2}`;
      await db.profile.update({ where: { userId: uid }, data: { avatarUrl: p1 } });
      await db.photo.createMany({
        data: [
          { userId: uid, url: p1, isMain: true,  order: 0 },
          { userId: uid, url: p2, isMain: false, order: 1 },
        ],
      });
      ok++;
      process.stdout.write(`\r  women ${i + 1}/${women.length}`);
    } catch (e) {
      fail++;
      console.error(`\n  ✗ woman ${i}: ${e.message}`);
    }
  }
  console.log();

  // ── Men ──────────────────────────────────────────────────────────────────────
  for (let i = 0; i < men.length; i++) {
    const uid = men[i].userId;
    const url1 = manPhotos[i % manPhotos.length];

    try {
      const f1 = `m_${i}_a.jpg`;
      const f2 = `m_${i}_b.jpg`;
      const dest1 = path.join("public","uploads","seed", f1);
      const dest2 = path.join("public","uploads","seed", f2);

      await download(url1, dest1);
      await makeCrop(dest1, dest2);
      await sleep(80);

      const p1 = `/uploads/seed/${f1}`, p2 = `/uploads/seed/${f2}`;
      await db.profile.update({ where: { userId: uid }, data: { avatarUrl: p1 } });
      await db.photo.createMany({
        data: [
          { userId: uid, url: p1, isMain: true,  order: 0 },
          { userId: uid, url: p2, isMain: false, order: 1 },
        ],
      });
      ok++;
      process.stdout.write(`\r  men   ${i + 1}/${men.length}`);
    } catch (e) {
      fail++;
      console.error(`\n  ✗ man ${i}: ${e.message}`);
    }
  }

  console.log(`\nDone: ${ok}/100 updated, ${fail} failed`);
}

main().catch(console.error).finally(() => db.$disconnect());
