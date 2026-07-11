import sharp from "sharp";
for (const f of ["w_0_a.jpg", "w_0_b.jpg", "m_0_a.jpg", "m_0_b.jpg"]) {
  const m = await sharp(`public/uploads/seed/${f}`).metadata();
  console.log(`${f}: ${m.width}×${m.height}px`);
}
