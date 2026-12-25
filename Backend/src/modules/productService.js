const furnitureProducts = require("./furnitureProducts");
const { createStockService, getStockForUpdate } = require("./stockService");

const PRODUCT_COLUMNS = [
  "id",
  "product_code",
  "name",
  "category",
  "subcategory",
  "mrp",
  "teak_mrp",
  "normal_wood_mrp",
  "offer",
  "offer_type",
  "offer_price",
  "selling_price",
  "total_stock",
  "rating",
  "status",
  "product_data",
  "created_at",
  "updated_at",
].map((column) => `p.${column}`).join(", ");

function parseProductData(value) {
  if (value == null) return {};
  if (typeof value === "object") return value;
  const parsed = JSON.parse(value);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Stored product data must be a JSON object.");
  }
  return parsed;
}

function toProduct(row) {
  const data = parseProductData(row.product_data);
  const availableStock = Number(row.available_stock ?? row.total_stock ?? 0);
  const minimumStock = Number(row.minimum_stock ?? 5);
  return {
    ...data,
    id: row.id,
    product_code: row.product_code || "",
    name: row.name,
    category: row.category,
    subcategory: row.subcategory || "",
    mrp: row.mrp,
    teak_mrp: row.teak_mrp == null ? null : Number(row.teak_mrp),
    normal_wood_mrp: row.normal_wood_mrp == null ? null : Number(row.normal_wood_mrp),
    offer: row.offer,
    offer_type: row.offer_type,
    offer_price: row.offer_price,
    selling_price: row.selling_price,
    total_stock: availableStock,
    available_stock: availableStock,
    reserved_stock: Number(row.reserved_stock || 0),
    damaged_stock: Number(row.damaged_stock || 0),
    minimum_stock: minimumStock,
    stock_type: row.stock_type || data.stock_type || "Ready-Made Furniture",
    deduction_rule: row.deduction_rule || data.deduction_rule || "deduct",
    rating: row.rating,
    status: row.status,
    inventory_status: availableStock <= 0
      ? "Out of Stock"
      : availableStock <= minimumStock
        ? "Low Stock"
        : "In Stock",
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

const PUBLIC_PRODUCT_FIELDS = [
  "image",
  "images",
  "main_image_index",
  "product_type",
  "description",
  "meta_title",
  "meta_description",
  "url_slug",
  "image_alt_text",
  "search_tags",
  "brand",
  "model_number",
  "material_type",
  "material",
  "wood_type",
  "colour",
  "finish_type",
  "height",
  "width",
  "depth",
  "weight",
  "seating_capacity",
  "warranty_period",
  "country_of_origin",
];
const PUBLIC_VARIANT_FIELDS = [
  "color",
  "colorName",
  "colour",
  "material",
  "size",
  "selectedSizes",
  "sizesStock",
  "stock",
  "mrp",
  "offer_type",
  "offer",
  "offer_price",
  "selling_price",
  "image",
  "images",
];
const PUBLIC_COMBO_ITEM_FIELDS = [
  "product_id",
  "quantity",
  "variant_index",
  "variant_color",
  "variant_size",
  "variant_material",
  "product_name",
];

function pickPublicFields(value, fields) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return fields.reduce((result, field) => {
    if (Object.prototype.hasOwnProperty.call(value, field)) result[field] = value[field];
    return result;
  }, {});
}

function toPublicProduct(product) {
  const totalStock = Number(product.available_stock ?? product.total_stock ?? 0);
  const publicProduct = {
    id: product.id,
    product_code: product.product_code,
    name: product.name,
    category: product.category,
    subcategory: product.subcategory,
    mrp: product.mrp,
    offer: product.offer,
    offer_type: product.offer_type,
    offer_price: product.offer_price,
    selling_price: product.selling_price,
    total_stock: totalStock,
    rating: product.rating,
  };

  for (const field of PUBLIC_PRODUCT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(product, field)) {
      publicProduct[field] = product[field];
    }
  }

  if (Array.isArray(product.variants)) {
    publicProduct.variants = product.variants.map((variant) =>
      pickPublicFields(variant, PUBLIC_VARIANT_FIELDS));
  }
  if (Array.isArray(product.combo_items)) {
    publicProduct.combo_items = product.combo_items.map((item) =>
      pickPublicFields(item, PUBLIC_COMBO_ITEM_FIELDS));
  }

  return publicProduct;
}

function getSeedVariants(product) {
  const materialColors = {
    "Solid Wood": ["Walnut Brown", "Natural Teak"],
    "Engineered Wood": ["White", "Oak"],
    Upholstered: ["Beige", "Grey"],
    Plywood: ["White", "Natural Oak"],
    Metal: ["Black", "Charcoal"],
  };
  const baseColor = product.colour || "Natural";
  const alternateColor = (materialColors[product.material_type] || ["Natural", "Walnut"])
    .find((color) => color.toLowerCase() !== baseColor.toLowerCase()) || "Natural";
  const name = product.name.toLowerCase();
  let sizes = ["Standard", "Large"];

  if (name.includes("mattress") || /\bbed\b/.test(name)) {
    sizes = ["Queen", "King"];
  } else if (name.includes("dining")) {
    sizes = ["4 Seater", "6 Seater"];
  } else if (name.includes("sofa")) {
    const capacity = Number(product.seating_capacity) || 5;
    sizes = [`${Math.max(2, capacity - 2)} Seater`, `${capacity} Seater`];
  } else if (name.includes("chair")) {
    sizes = ["Standard", "Wide"];
  }

  const stock = Number(product.total_stock) || 0;
  const firstVariantStock = Math.floor(stock / 2);
  const colors = [baseColor, alternateColor];

  return colors.map((color, index) => {
    const mrp = Number(product.mrp);
    const offer = Number(product.offer) || 0;
    const sellingPrice = Math.max(
      0,
      product.offer_type === "Percentage" ? mrp * (1 - offer / 100) : mrp - offer,
    );
    return {
      color,
      size: sizes[index],
      material: product.material_type,
      mrp,
      offer_type: product.offer_type,
      offer,
      selling_price: Number(sellingPrice.toFixed(2)),
      stock: index === 0 ? firstVariantStock : stock - firstVariantStock,
      image: "",
      images: [],
    };
  });
}

function createProductService(pool, codeSettingsService) {
  const stockService = createStockService(pool);

  async function getById(id) {
    const [rows] = await pool.execute(
      `SELECT ${PRODUCT_COLUMNS}, ps.available_stock, ps.reserved_stock, ps.damaged_stock,
              ps.minimum_stock, ps.stock_type, ps.deduction_rule
       FROM products p LEFT JOIN product_stock ps ON ps.product_id = p.id
       WHERE p.id = ? LIMIT 1`,
      [id],
    );
    return rows[0] ? toProduct(rows[0]) : null;
  }

  async function getBySlug(slug) {
    const [rows] = await pool.execute(
      `SELECT ${PRODUCT_COLUMNS}, ps.available_stock, ps.reserved_stock, ps.damaged_stock,
              ps.minimum_stock, ps.stock_type, ps.deduction_rule
       FROM products p LEFT JOIN product_stock ps ON ps.product_id = p.id
       WHERE JSON_UNQUOTE(JSON_EXTRACT(p.product_data, '$.url_slug')) = ?
       LIMIT 1`,
      [slug],
    );
    return rows[0] ? toProduct(rows[0]) : null;
  }

  async function assertSlugAvailable(slug, productId) {
    if (!slug) return;
    const [rows] = await pool.execute(
      `SELECT id
       FROM products
       WHERE JSON_UNQUOTE(JSON_EXTRACT(product_data, '$.url_slug')) = ?
         AND id <> ?
       LIMIT 1`,
      [slug, productId || 0],
    );
    if (rows.length) {
      const error = new Error("This product URL slug is already in use.");
      error.status = 409;
      throw error;
    }
  }

  async function generateCode(executor = pool) {
    return codeSettingsService.generateNextCode("product", executor);
  }

  async function save(product, actor) {
    const values = [
      product.product_code || null,
      product.name,
      product.category,
      product.subcategory || null,
      product.mrp,
      product.teak_mrp,
      product.normal_wood_mrp,
      product.offer,
      product.offer_type,
      product.offer_price,
      product.selling_price,
      product.total_stock,
      product.rating,
      product.status,
      JSON.stringify(product.data),
    ];

    const connection = await pool.getConnection();
    let productId = product.id;
    try {
      await connection.beginTransaction();
      if (product.id) {
        const existingStock = await getStockForUpdate(connection, product.id);
        if (!existingStock) {
          const error = new Error("Product was not found.");
          error.status = 404;
          throw error;
        }
        await connection.execute(
          `UPDATE products
           SET product_code = ?, name = ?, category = ?, subcategory = ?, mrp = ?,
               teak_mrp = ?, normal_wood_mrp = ?, offer = ?, offer_type = ?,
               offer_price = ?, selling_price = ?, total_stock = ?,
               rating = ?, status = ?, product_data = ?
           WHERE id = ?`,
          [
            ...values.slice(0, 11),
            Number(existingStock.available_stock),
            ...values.slice(12),
            product.id,
          ],
        );
        await stockService.changeProductStock(connection, {
          productId: product.id,
          quantity: product.total_stock,
          productData: product.data,
          reason: "Product management stock update",
          actor,
        });
      } else {
        const newValues = [...values];
        newValues[11] = 0;
        const [result] = await connection.execute(
          `INSERT INTO products
           (product_code, name, category, subcategory, mrp, teak_mrp, normal_wood_mrp,
            offer, offer_type, offer_price, selling_price, total_stock, rating, status, product_data)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          newValues,
        );
        productId = result.insertId;
        await stockService.initializeProduct(connection, {
          productId,
          quantity: product.total_stock,
          productData: product.data,
          actor,
        });
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
    return getById(productId);
  }

  return {
    async seedFurnitureProducts() {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        try {
          await connection.execute(
            "INSERT INTO app_seed_history (seed_key) VALUES (?)",
            ["sample-furniture-products-v1"],
          );
        } catch (error) {
          if (error.code === "ER_DUP_ENTRY") {
            await connection.rollback();
            return 0;
          }
          throw error;
        }

        let inserted = 0;
        for (const product of furnitureProducts) {
          const [existing] = await connection.execute(
            "SELECT id FROM products WHERE product_code = ? LIMIT 1",
            [product.product_code],
          );
          if (existing.length) continue;
          const productCode = await codeSettingsService.generateNextCode("product", connection);

          const mrp = Number(product.mrp);
          const offer = Number(product.offer) || 0;
          const offerPrice = Math.max(
            0,
            product.offer_type === "Percentage" ? mrp * (1 - offer / 100) : mrp - offer,
          );
          const data = {
            ...product,
            product_code: productCode,
            product_type: "Variable Product",
            status: "Active",
            rating: 5,
            offer_price: Number(offerPrice.toFixed(2)),
            selling_price: Number(offerPrice.toFixed(2)),
            variants: getSeedVariants(product),
            images: [],
            image_roles: [],
            main_image_index: 0,
          };

          const [insertResult] = await connection.execute(
            `INSERT INTO products
             (product_code, name, category, subcategory, mrp, offer, offer_type, offer_price,
              selling_price, total_stock, rating, status, product_data)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              productCode,
              product.name,
              product.category,
              product.subcategory,
              mrp,
              offer,
              product.offer_type,
              offerPrice,
              offerPrice,
              0,
              5,
              "Active",
              JSON.stringify(data),
            ],
          );
          await stockService.initializeProduct(connection, {
            productId: insertResult.insertId,
            quantity: Number(product.total_stock) || 0,
            productData: data,
            actor: "system-seed",
          });
          inserted += 1;
        }

        await connection.commit();
        return inserted;
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    },

    async list({
      page, limit, search, status, excludeComboProducts = false, category, material, color, minPrice, maxPrice,
      minRating, minOffer, onSale, availability, sort,
    }) {
      const filters = [];
      const parameters = [];

      if (excludeComboProducts) {
        filters.push("COALESCE(JSON_UNQUOTE(JSON_EXTRACT(p.product_data, '$.product_type')), '') <> 'Combo Product'");
      }
      if (search) {
        const searchTerm = `%${search}%`;
        filters.push("(p.name LIKE ? OR p.product_code LIKE ? OR p.category LIKE ? OR JSON_UNQUOTE(JSON_EXTRACT(p.product_data, '$.search_tags')) LIKE ?)");
        parameters.push(searchTerm, searchTerm, searchTerm, searchTerm);
      }
      if (status === "Low Stock") {
        filters.push("COALESCE(ps.available_stock, p.total_stock) > 0 AND COALESCE(ps.available_stock, p.total_stock) <= COALESCE(ps.minimum_stock, 5)");
      } else if (status === "Out of Stock") {
        filters.push("COALESCE(ps.available_stock, p.total_stock) <= 0");
      } else if (status === "In Stock") {
        filters.push("COALESCE(ps.available_stock, p.total_stock) > 0");
      } else if (["Active", "Inactive", "Draft"].includes(status)) {
        filters.push("p.status = ?");
        parameters.push(status);
      }
      if (category) {
        filters.push("p.category = ?");
        parameters.push(category);
      }
      if (material) {
        filters.push("JSON_UNQUOTE(JSON_EXTRACT(p.product_data, '$.material_type')) = ?");
        parameters.push(material);
      }
      if (color) {
        filters.push("JSON_UNQUOTE(JSON_EXTRACT(p.product_data, '$.colour')) = ?");
        parameters.push(color);
      }
      if (Number.isFinite(minPrice)) {
        filters.push("COALESCE(p.offer_price, p.selling_price, p.mrp) >= ?");
        parameters.push(minPrice);
      }
      if (Number.isFinite(maxPrice)) {
        filters.push("COALESCE(p.offer_price, p.selling_price, p.mrp) <= ?");
        parameters.push(maxPrice);
      }
      if (Number.isFinite(minRating)) {
        filters.push("p.rating >= ?");
        parameters.push(minRating);
      }
      if (Number.isFinite(minOffer)) {
        filters.push(`CASE
          WHEN p.offer_type = 'Percentage' THEN COALESCE(p.offer, 0)
          WHEN p.offer_type = 'Fixed Amount' AND p.mrp > 0 THEN COALESCE(p.offer, 0) / p.mrp * 100
          ELSE 0
        END >= ?`);
        parameters.push(minOffer);
      }
      if (onSale) {
        filters.push("p.offer > 0");
      }
      if (availability === "in-stock") {
        filters.push("COALESCE(ps.available_stock, p.total_stock) > 0");
      } else if (availability === "out-of-stock") {
        filters.push("COALESCE(ps.available_stock, p.total_stock) <= 0");
      }

      const whereClause = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
      const offset = (page - 1) * limit;
      const sortOrder = {
        featured: "p.created_at DESC, p.id DESC",
        "price-low": "COALESCE(p.offer_price, p.selling_price, p.mrp) ASC, p.id DESC",
        "price-high": "COALESCE(p.offer_price, p.selling_price, p.mrp) DESC, p.id DESC",
        rating: "p.rating DESC, p.id DESC",
      }[sort] || "p.created_at DESC, p.id DESC";
      const [rows] = await pool.execute(
        `SELECT ${PRODUCT_COLUMNS}, ps.available_stock, ps.reserved_stock, ps.damaged_stock,
                ps.minimum_stock, ps.stock_type, ps.deduction_rule
         FROM products p LEFT JOIN product_stock ps ON ps.product_id = p.id ${whereClause}
         ORDER BY ${sortOrder}
         LIMIT ? OFFSET ?`,
        [...parameters, limit, offset],
      );
      const [countRows] = await pool.execute(
        `SELECT COUNT(*) AS total FROM products p LEFT JOIN product_stock ps ON ps.product_id = p.id ${whereClause}`,
        parameters,
      );
      const statsWhereClause = excludeComboProducts
        ? "WHERE COALESCE(JSON_UNQUOTE(JSON_EXTRACT(p.product_data, '$.product_type')), '') <> 'Combo Product'"
        : "";
      const [statsRows] = await pool.execute(
        `SELECT COUNT(*) AS total,
                COALESCE(SUM(status = 'Active'), 0) AS active,
                COALESCE(SUM(status = 'Inactive'), 0) AS outOfStock,
                COALESCE(SUM(COALESCE(ps.available_stock, p.total_stock) > 0 AND
                  COALESCE(ps.available_stock, p.total_stock) <= COALESCE(ps.minimum_stock, 5)), 0) AS lowStock,
                MIN(COALESCE(p.offer_price, p.selling_price, p.mrp)) AS minRate,
                MAX(COALESCE(p.offer_price, p.selling_price, p.mrp)) AS maxRate
         FROM products p LEFT JOIN product_stock ps ON ps.product_id = p.id ${statsWhereClause}`,
      );
      const total = Number(countRows[0]?.total || 0);
      const stats = statsRows[0] || {};

      return {
        products: rows.map(toProduct),
        pagination: {
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
          page,
          limit,
        },
        stats: {
          total: Number(stats.total || 0),
          active: Number(stats.active || 0),
          outOfStock: Number(stats.outOfStock || 0),
          lowStock: Number(stats.lowStock || 0),
        },
        priceRange: {
          min: Number(stats.minRate || 0),
          max: Number(stats.maxRate || 0),
        },
      };
    },

    async getRoomCounts(slugs) {
      // Uses the exact same search logic as the shop page:
      // slug → "home-office" → "home office" → LIKE on name, product_code, category
      const results = await Promise.all(
        slugs.map(async (slug) => {
          const term = `%${slug.replace(/-/g, " ")}%`;
          const [rows] = await pool.execute(
            `SELECT COUNT(*) AS productCount
             FROM products p
             LEFT JOIN product_stock ps ON ps.product_id = p.id
             WHERE p.status = 'Active'
               AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(p.product_data, '$.product_type')), '') <> 'Combo Product'
               AND COALESCE(ps.available_stock, p.total_stock) > 0
               AND (p.name LIKE ? OR p.product_code LIKE ? OR p.category LIKE ?)`,
            [term, term, term],
          );
          return { slug, productCount: Number(rows[0]?.productCount || 0) };
        }),
      );
      return results;
    },

    async getById(id) {
      return getById(id);
    },

    async getPublicById(id) {
      const product = await getById(id);
      if (!product || product.status !== "Active") return null;
      return toPublicProduct(product);
    },

    async getPublicBySlug(slug) {
      const product = await getBySlug(slug);
      if (!product || product.status !== "Active") return null;
      return toPublicProduct(product);
    },

    async getSeoEntries() {
      const [rows] = await pool.execute(
        `SELECT p.id, p.updated_at,
                COALESCE(JSON_UNQUOTE(JSON_EXTRACT(p.product_data, '$.url_slug')), '') AS url_slug
         FROM products p
         WHERE p.status = 'Active'
           AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(p.product_data, '$.product_type')), '') <> 'Combo Product'
         ORDER BY p.updated_at DESC`,
      );
      return rows.map((row) => ({
        id: Number(row.id),
        slug: String(row.url_slug || "").trim(),
        updatedAt: row.updated_at,
      }));
    },

    async create(product, actor) {
      await assertSlugAvailable(product.data.url_slug, null);
      if (product.product_code) return save(product);

      for (let attempt = 0; attempt < 3; attempt += 1) {
        const productCode = await generateCode();
        try {
          return await save({
            ...product,
            product_code: productCode,
            data: { ...product.data, product_code: productCode },
          }, actor);
        } catch (error) {
          if (error.code !== "ER_DUP_ENTRY" || attempt === 2) throw error;
        }
      }
      throw new Error("Could not generate an available product SKU.");
    },

    async update(id, product, actor) {
      const existing = await getById(id);
      if (!existing) return null;
      await assertSlugAvailable(product.data.url_slug, id);
      return save({ ...product, id }, actor);
    },

    async delete(id) {
      const [result] = await pool.execute("DELETE FROM products WHERE id = ?", [id]);
      return result.affectedRows > 0;
    },

    generateCode,
  };
}

module.exports = { createProductService, toProduct };
