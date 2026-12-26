const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");

const BANNER_UPLOADS_DIRECTORY = path.resolve(__dirname, "..", "..", "uploads", "banners");
const BANNER_COLUMNS = [
  "id",
  "banner_code",
  "title",
  "subtitle",
  "description",
  "offer",
  "destination_link",
  "destination_links",
  "target_section",
  "is_published",
  "desktop_image",
  "mobile_image",
  "created_at",
  "updated_at",
].join(", ");

async function optimizeLegacyBannerImages(pool, uploadsDirectory = BANNER_UPLOADS_DIRECTORY) {
  const [rows] = await pool.execute("SELECT id, desktop_image, mobile_image FROM banners");
  let updatedCount = 0;

  for (const row of rows) {
    const optimizedImages = new Map();
    const optimizeImage = async (image) => {
      if (typeof image !== "string") return image;
      const match = image.match(/^\/uploads\/banners\/([A-Za-z0-9_-]+)\.(png|jpe?g)$/i);
      if (!match) return image;

      if (optimizedImages.has(image)) return optimizedImages.get(image);

      const sourcePath = path.join(uploadsDirectory, `${match[1]}.${match[2]}`);
      const webpPath = path.join(uploadsDirectory, `${match[1]}.webp`);
      try {
        await fs.access(sourcePath);
      } catch (error) {
        if (error.code === "ENOENT") return image;
        throw error;
      }

      try {
        await fs.access(webpPath);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        const buffer = await sharp(sourcePath)
          .rotate()
          .resize({
            width: 1920,
            height: 1920,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 80, effort: 4 })
          .toBuffer();
        try {
          await fs.writeFile(webpPath, buffer, { flag: "wx" });
        } catch (writeError) {
          if (writeError.code !== "EEXIST") throw writeError;
        }
      }

      const webpImage = image.replace(/\.(png|jpe?g)$/i, ".webp");
      optimizedImages.set(image, webpImage);
      return webpImage;
    };

    const desktopImage = await optimizeImage(row.desktop_image);
    const mobileImage = await optimizeImage(row.mobile_image);
    if (desktopImage === row.desktop_image && mobileImage === row.mobile_image) continue;

    await pool.execute(
      "UPDATE banners SET desktop_image = ?, mobile_image = ?, image_url = ? WHERE id = ?",
      [desktopImage, mobileImage, desktopImage, row.id],
    );
    updatedCount += 1;
  }

  return updatedCount;
}

function createBannerService(pool, codeSettingsService) {
  const getById = async (id) => {
    const [rows] = await pool.execute(
      `SELECT ${BANNER_COLUMNS} FROM banners WHERE id = ? LIMIT 1`,
      [id],
    );
    return rows[0] || null;
  };

  return {
    async migrateLegacyImages() {
      return optimizeLegacyBannerImages(pool);
    },

    async list() {
      const [rows] = await pool.execute(
        `SELECT ${BANNER_COLUMNS} FROM banners ORDER BY created_at DESC, id DESC`,
      );
      return rows;
    },

    async listPublishedHero() {
      const [rows] = await pool.execute(
        `SELECT ${BANNER_COLUMNS} FROM banners
         WHERE is_published = 1 AND target_section = 'hero'
         ORDER BY created_at DESC, id DESC`,
      );
      return rows;
    },

    async listPublishedOffers() {
      const [rows] = await pool.execute(
        `SELECT ${BANNER_COLUMNS} FROM banners
         WHERE is_published = 1 AND target_section = 'offers'
         ORDER BY created_at DESC, id DESC`,
      );
      return rows;
    },

    getById,

    async create(banner) {
      const bannerCode = await codeSettingsService.generateNextCode("heroBanner");
      const [result] = await pool.execute(
        `INSERT INTO banners
         (banner_code, title, subtitle, description, offer, destination_link, destination_links, target_section, is_published,
          desktop_image, mobile_image, image_url, link_url, status, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          bannerCode,
          banner.title,
          banner.subtitle,
          banner.description,
          banner.offer,
          banner.destination_link,
          JSON.stringify(banner.destination_links || []),
          banner.target_section,
          banner.is_published,
          banner.desktop_image,
          banner.mobile_image,
          banner.desktop_image,
          banner.destination_link || null,
          banner.is_published ? "Active" : "Inactive",
          0,
        ],
      );
      return getById(result.insertId);
    },

    async update(id, banner) {
      await pool.execute(
        `UPDATE banners
         SET title = ?, subtitle = ?, description = ?, offer = ?, destination_link = ?, destination_links = ?,
             target_section = ?, is_published = ?, desktop_image = ?, mobile_image = ?,
             image_url = ?, link_url = ?, status = ?
         WHERE id = ?`,
        [
          banner.title,
          banner.subtitle,
          banner.description,
          banner.offer,
          banner.destination_link,
          JSON.stringify(banner.destination_links || []),
          banner.target_section,
          banner.is_published,
          banner.desktop_image,
          banner.mobile_image,
          banner.desktop_image,
          banner.destination_link || null,
          banner.is_published ? "Active" : "Inactive",
          id,
        ],
      );
      return getById(id);
    },

    async delete(id) {
      const banner = await getById(id);
      if (!banner) return null;
      const [result] = await pool.execute("DELETE FROM banners WHERE id = ?", [id]);
      return result.affectedRows > 0 ? banner : null;
    },
  };
}

module.exports = { createBannerService, optimizeLegacyBannerImages };
