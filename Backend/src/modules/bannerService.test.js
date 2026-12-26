const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const sharp = require("sharp");
const { optimizeLegacyBannerImages } = require("./bannerService");

test("optimizeLegacyBannerImages converts existing PNG banners to cached WebP assets", async () => {
  const uploadsDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "banner-images-"));
  const legacyUrl = "/uploads/banners/legacy-banner.png";
  const sourcePath = path.join(uploadsDirectory, "legacy-banner.png");
  const rows = [
    { id: 7, desktop_image: legacyUrl, mobile_image: legacyUrl, image_url: legacyUrl },
    {
      id: 8,
      desktop_image: "/uploads/banners/missing-banner.jpg",
      mobile_image: null,
      image_url: "/uploads/banners/missing-banner.jpg",
    },
    {
      id: 9,
      desktop_image: "https://images.example.com/promotion.png",
      mobile_image: null,
      image_url: "https://images.example.com/promotion.png",
    },
  ];
  const updates = [];

  try {
    await sharp({
      create: {
        width: 2400,
        height: 1200,
        channels: 3,
        background: { r: 120, g: 80, b: 50 },
      },
    }).png().toFile(sourcePath);

    const pool = {
      async execute(query, parameters = []) {
        if (query === "SELECT id, desktop_image, mobile_image FROM banners") {
          return [[...rows]];
        }
        if (query === "UPDATE banners SET desktop_image = ?, mobile_image = ?, image_url = ? WHERE id = ?") {
          updates.push(parameters);
          const row = rows.find((entry) => entry.id === parameters[3]);
          [row.desktop_image, row.mobile_image, row.image_url] = parameters;
          return [{ affectedRows: 1 }];
        }
        throw new Error(`Unexpected query: ${query}`);
      },
    };

    assert.equal(await optimizeLegacyBannerImages(pool, uploadsDirectory), 1);
    assert.deepEqual(
      [rows[0].desktop_image, rows[0].mobile_image, rows[0].image_url],
      [
        "/uploads/banners/legacy-banner.webp",
        "/uploads/banners/legacy-banner.webp",
        "/uploads/banners/legacy-banner.webp",
      ],
    );

    const webpPath = path.join(uploadsDirectory, "legacy-banner.webp");
    const [sourceStats, webpStats, webpBuffer] = await Promise.all([
      fs.stat(sourcePath),
      fs.stat(webpPath),
      fs.readFile(webpPath),
    ]);
    const metadata = await sharp(webpBuffer).metadata();
    assert.equal(metadata.format, "webp");
    assert.equal(metadata.width, 1920);
    assert.ok(webpStats.size < sourceStats.size);
    assert.equal(updates.length, 1);
    assert.equal(await optimizeLegacyBannerImages(pool, uploadsDirectory), 0);
    assert.equal(updates.length, 1);
  } finally {
    await fs.rm(uploadsDirectory, { recursive: true, force: true });
  }
});
