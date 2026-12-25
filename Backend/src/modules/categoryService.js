const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");
const furnitureCategories = require("./furnitureCategories");

const CATEGORY_COLUMNS = "id, cat_id AS catId, name, description, subcategory, images, status, created_at, updated_at";
const CATEGORY_UPLOADS_DIRECTORY = path.resolve(__dirname, "..", "..", "uploads", "categories");
const DEFAULT_CATEGORIES_SEED_KEY = "default-furniture-categories-v1";
const CATEGORY_CODE_SETTINGS_MIGRATION_KEY = "category-codes-settings-v1";
const CATEGORY_OWNER_MIGRATION_KEY = "category-owner-assigned-v1";

function parseArray(value, fieldName) {
  if (value == null) {
    return [];
  }
  if (Array.isArray(value)) {
    return value;
  }

  const parsed = JSON.parse(value);
  if (!Array.isArray(parsed)) {
    throw new Error(`Stored category ${fieldName} must be a JSON array.`);
  }
  return parsed;
}

function toCategory(row) {
  return {
    ...row,
    subcategory: parseArray(row.subcategory, "subcategories"),
    images: parseArray(row.images, "images"),
  };
}

async function optimizeLegacyCategoryImages(pool, uploadsDirectory = CATEGORY_UPLOADS_DIRECTORY) {
  const [rows] = await pool.execute("SELECT id, images FROM categories");
  let updatedCount = 0;

  for (const row of rows) {
    const images = parseArray(row.images, "images");
    let updated = false;

    for (let index = 0; index < images.length; index += 1) {
      const match = typeof images[index] === "string"
        ? images[index].match(/^\/uploads\/categories\/([A-Za-z0-9_-]+)\.(png|jpe?g)$/i)
        : null;
      if (!match) continue;

      const sourcePath = path.join(uploadsDirectory, `${match[1]}.${match[2]}`);
      const webpPath = path.join(uploadsDirectory, `${match[1]}.webp`);
      try {
        await fs.access(sourcePath);
      } catch (error) {
        if (error.code === "ENOENT") continue;
        throw error;
      }

      try {
        await fs.access(webpPath);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        const buffer = await sharp(sourcePath)
          .rotate()
          .resize({
            width: 1000,
            height: 1000,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 78, effort: 4 })
          .toBuffer();
        try {
          await fs.writeFile(webpPath, buffer, { flag: "wx" });
        } catch (writeError) {
          if (writeError.code !== "EEXIST") throw writeError;
        }
      }

      images[index] = images[index].replace(/\.(png|jpe?g)$/i, ".webp");
      updated = true;
    }

    if (updated) {
      await pool.execute("UPDATE categories SET images = ? WHERE id = ?", [
        JSON.stringify(images),
        row.id,
      ]);
      updatedCount += 1;
    }
  }

  return updatedCount;
}

function createCategoryService(pool, codeSettingsService) {
  return {
    async migrateLegacyImages() {
      return optimizeLegacyCategoryImages(pool);
    },

    async list() {
      const [rows] = await pool.execute(
        `SELECT ${CATEGORY_COLUMNS}, COALESCE(product_counts.productCount, 0) AS productCount
         FROM categories
         LEFT JOIN (
           SELECT category, COUNT(*) AS productCount
           FROM products
           GROUP BY category
         ) product_counts ON product_counts.category = categories.name
         ORDER BY created_at DESC, id DESC`,
      );
      return rows.map(toCategory);
    },

    async generateCode(executor = pool) {
      return codeSettingsService.generateNextCode("category", executor);
    },

    async migrateCodesToSettings() {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        try {
          await connection.execute(
            "INSERT INTO app_seed_history (seed_key) VALUES (?)",
            [CATEGORY_CODE_SETTINGS_MIGRATION_KEY],
          );
        } catch (error) {
          if (error.code === "ER_DUP_ENTRY") {
            await connection.rollback();
            return;
          }
          throw error;
        }

        const settings = await codeSettingsService.getSettings(connection);
        const categoryPrefix = `${settings.shopPrefix}${settings.separator}${settings.codes.category.prefix}${settings.separator}`;
        const [categories] = await connection.execute(
          "SELECT id, cat_id FROM categories ORDER BY id ASC",
        );

        for (const category of categories) {
          const suffix = typeof category.cat_id === "string" && category.cat_id.startsWith(categoryPrefix)
            ? category.cat_id.slice(categoryPrefix.length)
            : "";
          if (/^\d+$/.test(suffix) && suffix.length >= settings.codes.category.digits) {
            continue;
          }

          const catId = await codeSettingsService.generateNextCode("category", connection);
          await connection.execute(
            "UPDATE categories SET cat_id = ? WHERE id = ?",
            [catId, category.id],
          );
        }

        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    },

    async create(category) {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const catId = await codeSettingsService.generateNextCode("category");
        try {
          const [result] = await pool.execute(
            `INSERT INTO categories (cat_id, name, description, subcategory, images, user_id)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
              catId,
              category.name,
              category.description,
              JSON.stringify(category.subcategory),
              JSON.stringify(category.images),
              category.userId,
            ],
          );
          return { id: result.insertId, catId };
        } catch (error) {
          if (error.code !== "ER_DUP_ENTRY" || attempt === 2) throw error;
        }
      }
      throw new Error("Could not generate an available category code.");
    },

    async seedDefaults() {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        try {
          await connection.execute(
            "INSERT INTO app_seed_history (seed_key) VALUES (?)",
            [DEFAULT_CATEGORIES_SEED_KEY],
          );
        } catch (error) {
          if (error.code === "ER_DUP_ENTRY") {
            await connection.rollback();
            return;
          }
          throw error;
        }

        for (const category of furnitureCategories) {
          const catId = await codeSettingsService.generateNextCode("category", connection);
          try {
            await connection.execute(
              `INSERT INTO categories (cat_id, name, description, subcategory, images)
               VALUES (?, ?, ?, ?, ?)`,
              [
                catId,
                category.name,
                "",
                JSON.stringify(category.subcategories),
                JSON.stringify([]),
              ],
            );
          } catch (error) {
            if (error.code !== "ER_DUP_ENTRY") {
              throw error;
            }
          }
        }

        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    },

    async assignExistingToUser(userId) {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        try {
          await connection.execute(
            "INSERT INTO app_seed_history (seed_key) VALUES (?)",
            [CATEGORY_OWNER_MIGRATION_KEY],
          );
        } catch (error) {
          if (error.code === "ER_DUP_ENTRY") {
            await connection.rollback();
            return;
          }
          throw error;
        }

        await connection.execute(
          "UPDATE categories SET user_id = ?",
          [userId],
        );
        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    },

    async update(catId, category) {
      const [result] = await pool.execute(
        `UPDATE categories
         SET name = ?, description = ?, subcategory = ?, images = ?
         WHERE cat_id = ?`,
        [
          category.name,
          category.description,
          JSON.stringify(category.subcategory),
          JSON.stringify(category.images),
          catId,
        ],
      );

      if (result.affectedRows > 0) {
        return true;
      }

      const [rows] = await pool.execute(
        "SELECT id FROM categories WHERE cat_id = ? LIMIT 1",
        [catId],
      );
      return rows.length > 0;
    },

    async delete(catId) {
      const [result] = await pool.execute(
        "DELETE FROM categories WHERE cat_id = ?",
        [catId],
      );
      return result.affectedRows > 0;
    },
  };
}

module.exports = { createCategoryService, optimizeLegacyCategoryImages };
