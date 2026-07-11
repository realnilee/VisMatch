import sharp from "sharp";
const meta = await sharp("Подарки пнг.png").metadata();
console.log(meta.width, meta.height);
