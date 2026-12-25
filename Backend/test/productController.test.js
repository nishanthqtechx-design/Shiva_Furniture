const assert = require("node:assert/strict");
const test = require("node:test");
const { createProductController } = require("../src/controllers/productController");

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("product creation normalizes and stores SEO fields", async () => {
  let savedProduct;
  const controller = createProductController({
    async create(product) {
      savedProduct = product;
      return { id: 12, ...product };
    },
  });
  const response = createResponse();

  await controller.handler5({
    auth: { user_id: 3 },
    body: {
      name: "Premium Teak Chair",
      product_code: "CHAIR-01",
      category: "Living Room",
      mrp: 10000,
      offer: 10,
      offer_type: "Percentage",
      offer_price: 9000,
      selling_price: 9000,
      total_stock: 4,
      rating: 5,
      status: "Active",
      url_slug: "Premium Teak Chair",
      meta_title: "Premium Teak Chair | Shiva",
      image_alt_text: "Teak wood chair",
      search_tags: "teak chair, solid wood",
    },
  }, response, (error) => { throw error; });

  assert.equal(response.statusCode, 201);
  assert.equal(savedProduct.data.url_slug, "premium-teak-chair");
  assert.equal(savedProduct.data.meta_title, "Premium Teak Chair | Shiva");
  assert.equal(savedProduct.data.image_alt_text, "Teak wood chair");
  assert.equal(savedProduct.data.search_tags, "teak chair, solid wood");
});

test("product creation generates Tamil Nadu SEO defaults when optional SEO fields are blank", async () => {
  let savedProduct;
  const controller = createProductController({
    async create(product) {
      savedProduct = product;
      return { id: 21, ...product };
    },
  });
  const response = createResponse();

  await controller.handler5({
    auth: { user_id: 3 },
    body: {
      name: "Solid Wood Dining Table",
      category: "Dining Room Furniture",
      mrp: 25000,
      total_stock: 2,
    },
  }, response, (error) => { throw error; });

  assert.equal(response.statusCode, 201);
  assert.match(savedProduct.data.meta_title, /Tamil Nadu/);
  assert.match(savedProduct.data.meta_description, /delivery across Tamil Nadu/);
  assert.match(savedProduct.data.search_tags, /Dining Room Furniture/);
  assert.equal(savedProduct.data.image_alt_text, "Solid Wood Dining Table furniture from Shiva Furnitures");
});

test("product listing forwards price range, rating, offer, availability, and sort filters", async () => {
  let receivedFilters;
  const controller = createProductController({
    async list(filters) {
      receivedFilters = filters;
      return { products: [], priceRange: { min: 12500, max: 75000 } };
    },
  });
  const response = createResponse();

  await controller.handler1({
    query: {
      minPrice: "12500",
      maxPrice: "50000",
      minRating: "1",
      minOffer: "20",
      availability: "out-of-stock",
      sort: "price-low",
    },
  }, response, (error) => { throw error; });

  assert.equal(receivedFilters.minPrice, 12500);
  assert.equal(receivedFilters.maxPrice, 50000);
  assert.equal(receivedFilters.minRating, 1);
  assert.equal(receivedFilters.minOffer, 20);
  assert.equal(receivedFilters.availability, "out-of-stock");
  assert.equal(receivedFilters.sort, "price-low");
  assert.deepEqual(response.body.priceRange, { min: 12500, max: 75000 });
});

test("product creation persists Teak and Normal Wood MRPs separately", async () => {
  let savedProduct;
  const controller = createProductController({
    async create(product) {
      savedProduct = product;
      return { id: 13, ...product };
    },
  });
  const response = createResponse();

  await controller.handler5({
    auth: { user_id: 3 },
    body: {
      name: "Wood dining table",
      product_code: "TABLE-01",
      category: "Dining Room",
      mrp: 30000,
      offer: 0,
      offer_type: "Fixed Amount",
      offer_price: 30000,
      selling_price: 30000,
      total_stock: 10,
      rating: 5,
      status: "Active",
      variants: [
        { material: "Teak Wood", mrp: "30000" },
        { material: "Normal Wood", mrp: "17500" },
      ],
    },
  }, response, (error) => { throw error; });

  assert.equal(response.statusCode, 201);
  assert.equal(savedProduct.teak_mrp, 30000);
  assert.equal(savedProduct.normal_wood_mrp, 17500);
  assert.equal(savedProduct.data.teak_mrp, 30000);
  assert.equal(savedProduct.data.normal_wood_mrp, 17500);
});

test("product creation allows one optional wood MRP", async () => {
  let savedProduct;
  const controller = createProductController({
    async create(product) {
      savedProduct = product;
      return { id: 14, ...product };
    },
  });
  const response = createResponse();

  await controller.handler5({
    auth: { user_id: 3 },
    body: {
      name: "Wood dining table",
      product_code: "TABLE-02",
      category: "Dining Room",
      mrp: 30000,
      total_stock: 10,
      variants: [{ material: "Teak Wood", mrp: "30000" }],
    },
  }, response, (error) => { throw error; });

  assert.equal(response.statusCode, 201);
  assert.equal(savedProduct.teak_mrp, 30000);
  assert.equal(savedProduct.normal_wood_mrp, null);
  assert.equal(savedProduct.data.teak_mrp, 30000);
  assert.equal(savedProduct.data.normal_wood_mrp, null);
});

test("public product details can be resolved by URL slug", async () => {
  let requestedSlug;
  const expectedProduct = { id: 12, url_slug: "premium-teak-chair" };
  const controller = createProductController({
    async getPublicBySlug(slug) {
      requestedSlug = slug;
      return expectedProduct;
    },
  });
  const response = createResponse();

  await controller.handler3({ params: { id: "premium-teak-chair" } }, response, (error) => { throw error; });

  assert.equal(requestedSlug, "premium-teak-chair");
  assert.equal(response.body, expectedProduct);
});
