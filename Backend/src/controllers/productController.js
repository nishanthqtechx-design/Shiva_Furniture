function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function parseNumber(value, field, fallback) {
  if (value === undefined || value === null || value === "") {
    if (fallback !== undefined) return fallback;
    throw badRequest(`${field} is required.`);
  }
  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw badRequest(`${field} must be a valid number.`);
  }
  return number;
}

function createProductSlug(value) {
  const slug = String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug && /^\d+$/.test(slug) ? `product-${slug}` : slug;
}

function normalizeProduct(body, existing = {}) {
  const input = { ...existing, ...body };
  if (input.product_type === "Combo Product") {
    throw badRequest("Create and manage combo products from the Combo Management page.");
  }
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const category = typeof input.category === "string" ? input.category.trim() : "";
  const productCode = typeof input.product_code === "string" ? input.product_code.trim() : "";
  const subcategory = typeof input.subcategory === "string" ? input.subcategory.trim() : "";
  const urlSlug = createProductSlug(input.url_slug || name);
  const metaTitle = typeof input.meta_title === "string" && input.meta_title.trim()
    ? input.meta_title.trim().slice(0, 60)
    : `${name} | Furniture Tamil Nadu | Shiva Furnitures`.slice(0, 60);
  const metaDescription = typeof input.meta_description === "string" && input.meta_description.trim()
    ? input.meta_description.trim().slice(0, 160)
    : `Shop ${name} ${category.toLowerCase()} at Shiva Furnitures. Quality furniture with delivery across Tamil Nadu.`.slice(0, 160);
  const searchTags = typeof input.search_tags === "string" && input.search_tags.trim()
    ? input.search_tags.trim().slice(0, 500)
    : [...new Set([name, subcategory, category, `${name} Tamil Nadu`, "Shiva Furnitures"].filter(Boolean))].join(", ").slice(0, 500);
  const imageAltText = typeof input.image_alt_text === "string" && input.image_alt_text.trim()
    ? input.image_alt_text.trim().slice(0, 160)
    : `${name} furniture from Shiva Furnitures`.slice(0, 160);

  if (!name || name.length > 191) {
    throw badRequest("Product name is required and must be 191 characters or fewer.");
  }
  if (!category || category.length > 191) {
    throw badRequest("Product category is required and must be 191 characters or fewer.");
  }
  if (productCode.length > 128) {
    throw badRequest("Product SKU must be 128 characters or fewer.");
  }
  if (urlSlug.length > 120) {
    throw badRequest("Product URL slug must be 120 characters or fewer.");
  }

  const mrp = parseNumber(input.mrp, "MRP");
  if (mrp <= 0) throw badRequest("MRP must be greater than zero.");

  const offerType = input.offer_type || "Percentage";
  if (!["Percentage", "Fixed Amount"].includes(offerType)) {
    throw badRequest("Offer type must be Percentage or Fixed Amount.");
  }
  const offer = parseNumber(input.offer, "Offer", 0);
  if (offer < 0 || (offerType === "Percentage" && offer > 100)) {
    throw badRequest("Offer value is outside the allowed range.");
  }

  const calculatedOfferPrice = Math.max(
    0,
    offerType === "Percentage" ? mrp * (1 - offer / 100) : mrp - offer,
  );
  const offerPrice = parseNumber(input.offer_price, "Offer price", calculatedOfferPrice);
  if (offerPrice < 0 || offerPrice > mrp) {
    throw badRequest("Offer price must be between zero and MRP.");
  }

  const sellingPrice = parseNumber(input.selling_price, "Selling price", offerPrice);
  if (sellingPrice < 0 || sellingPrice > mrp) {
    throw badRequest("Selling price must be between zero and MRP.");
  }

  const totalStock = parseNumber(input.total_stock ?? input.stock, "Available stock", 0);
  if (!Number.isInteger(totalStock) || totalStock < 0) {
    throw badRequest("Available stock must be a non-negative whole number.");
  }

  const rating = parseNumber(input.rating, "Product rating", 5);
  if (rating < 1 || rating > 5) {
    throw badRequest("Product rating must be between 1 and 5.");
  }

  const status = input.status || "Active";
  if (!["Active", "Inactive", "Draft"].includes(status)) {
    throw badRequest("Product status must be Active, Inactive, or Draft.");
  }

  const variants = Array.isArray(input.variants) ? input.variants : [];
  const variantMrp = (materials, label) => {
    const variant = variants.find((item) =>
      materials.includes(String(item?.material || "").trim().toLowerCase()),
    );
    if (!variant || variant.mrp == null || String(variant.mrp).trim() === "") return null;
    const value = parseNumber(variant.mrp, label);
    if (value <= 0) throw badRequest(`${label} must be greater than zero.`);
    return value;
  };
  const teakMrp = variantMrp(["teak", "teak wood"], "Teak Wood MRP");
  const normalWoodMrp = variantMrp(["normal", "normal wood"], "Normal Wood MRP");

  const data = { ...input };
  delete data.id;
  delete data.inventory_status;
  delete data.created_at;
  delete data.updated_at;
  Object.assign(data, {
    name,
    url_slug: urlSlug,
    meta_title: metaTitle,
    meta_description: metaDescription,
    search_tags: searchTags,
    image_alt_text: imageAltText,
    product_code: productCode,
    category,
    subcategory,
    mrp,
    teak_mrp: teakMrp,
    normal_wood_mrp: normalWoodMrp,
    offer,
    offer_type: offerType,
    offer_price: offerPrice,
    selling_price: sellingPrice,
    total_stock: totalStock,
    rating,
    status,
  });

  return {
    id: existing.id,
    product_code: productCode,
    name,
    meta_title: metaTitle,
    meta_description: metaDescription,
    search_tags: searchTags,
    image_alt_text: imageAltText,
    category,
    subcategory,
    mrp,
    teak_mrp: teakMrp,
    normal_wood_mrp: normalWoodMrp,
    offer,
    offer_type: offerType,
    offer_price: offerPrice,
    selling_price: sellingPrice,
    total_stock: totalStock,
    rating,
    status,
    data,
  };
}

function parseId(value) {
  if (!/^\d+$/.test(value) || Number(value) < 1) {
    throw badRequest("Product ID must be a positive integer.");
  }
  return Number(value);
}

function createProductController(productService) {
  
  const handlers = {};


  handlers.handler0 = async (request, response, next) => {
    try {
      const ROOM_SLUGS = [
        "living-room",
        "bedroom",
        "dining-room",
        "home-office",
        "kids-room",
        "outdoor",
      ];
      const counts = await productService.getRoomCounts(ROOM_SLUGS);
      return response.json(counts);
    } catch (error) {
      return next(error);
    }
  };



  handlers.handler1 = async (request, response, next) => {
    try {
      const page = Math.max(1, Number.parseInt(request.query.page, 10) || 1);
      const limit = Math.min(100, Math.max(1, Number.parseInt(request.query.limit, 10) || 10));
      const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
      const status = typeof request.query.status === "string" ? request.query.status : "All";
      const category = typeof request.query.category === "string" ? request.query.category.trim() : "";
      const excludeComboProducts = request.query.exclude_combo_products === "true";
      const minPrice = typeof request.query.minPrice === "string" ? Number(request.query.minPrice) : undefined;
      const maxPrice = typeof request.query.maxPrice === "string" ? Number(request.query.maxPrice) : undefined;
      const minRating = typeof request.query.minRating === "string" ? Number(request.query.minRating) : undefined;
      const minOffer = typeof request.query.minOffer === "string" ? Number(request.query.minOffer) : undefined;
      const availability = ["in-stock", "out-of-stock"].includes(request.query.availability)
        ? request.query.availability
        : undefined;
      const sort = typeof request.query.sort === "string" ? request.query.sort : undefined;
      return response.json(await productService.list({
        page,
        limit,
        search,
        status,
        category,
        excludeComboProducts,
        minPrice: Number.isFinite(minPrice) && minPrice >= 0 ? minPrice : undefined,
        maxPrice: Number.isFinite(maxPrice) && maxPrice >= 0 ? maxPrice : undefined,
        minRating: Number.isFinite(minRating) && minRating >= 1 && minRating <= 5 ? minRating : undefined,
        minOffer: Number.isFinite(minOffer) && minOffer >= 0 && minOffer <= 100 ? minOffer : undefined,
        availability,
        sort,
      }));
    } catch (error) {
      return next(error);
    }
  };



  handlers.handler2 = async (request, response, next) => {
    try {
      return response.json({ latestCode: await productService.generateCode() });
    } catch (error) {
      return next(error);
    }
  };



  handlers.handler3 = async (request, response, next) => {
    try {
      const identifier = request.params.id;
      const product = /^\d+$/.test(identifier)
        ? await productService.getPublicById(parseId(identifier))
        : await productService.getPublicBySlug(identifier);
      if (!product) return response.status(404).json({ message: "Product was not found." });
      return response.json(product);
    } catch (error) {
      if (error.status === 400) return response.status(400).json({ message: error.message });
      return next(error);
    }
  };



  handlers.handler4 = async (request, response, next) => {
    try {
      const product = await productService.getById(parseId(request.params.id));
      if (!product) return response.status(404).json({ message: "Product was not found." });
      return response.json(product);
    } catch (error) {
      if (error.status === 400) return response.status(400).json({ message: error.message });
      return next(error);
    }
  };



  handlers.handler5 = async (request, response, next) => {
    try {
      const product = await productService.create(normalizeProduct(request.body || {}), request.auth.user_id);
      return response.status(201).json(product);
    } catch (error) {
      if (error.status === 400) return response.status(400).json({ message: error.message });
      if (error.status === 409) return response.status(409).json({ message: error.message });
      if (error.code === "ER_DUP_ENTRY") {
        return response.status(409).json({ message: "A product with this SKU already exists." });
      }
      return next(error);
    }
  };



  handlers.handler6 = async (request, response, next) => {
    try {
      const id = parseId(request.params.id);
      const existing = await productService.getById(id);
      if (!existing) return response.status(404).json({ message: "Product was not found." });
      const product = await productService.update(id, normalizeProduct(request.body || {}, existing), request.auth.user_id);
      return response.json(product);
    } catch (error) {
      if (error.status === 400) return response.status(400).json({ message: error.message });
      if (error.status === 409) return response.status(409).json({ message: error.message });
      if (error.code === "ER_DUP_ENTRY") {
        return response.status(409).json({ message: "A product with this SKU already exists." });
      }
      return next(error);
    }
  };



  handlers.handler7 = async (request, response, next) => {
    try {
      const deleted = await productService.delete(parseId(request.params.id));
      if (!deleted) return response.status(404).json({ message: "Product was not found." });
      return response.json({ message: "Product deleted successfully." });
    } catch (error) {
      if (error.status === 400) return response.status(400).json({ message: error.message });
      return next(error);
    }
  };


  return handlers;

}

module.exports = { createProductController };
