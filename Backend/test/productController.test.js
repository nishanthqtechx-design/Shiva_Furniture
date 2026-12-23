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
