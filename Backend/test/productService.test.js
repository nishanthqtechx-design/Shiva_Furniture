const assert = require("node:assert/strict");
const test = require("node:test");
const { createProductService } = require("../src/modules/productService");

test("public product details retain material and variant pricing fields", async () => {
  const productData = {
    variants: [
      { material: "Teak wood", mrp: 40000, offer: 0, offer_type: "Percentage", selling_price: 40000 },
      { material: "Normal wood", mrp: 26000, offer: 0, offer_type: "Percentage", selling_price: 26000 },
    ],
  };
  const row = {
    id: 8,
    product_code: "BED-08",
    name: "Wood bed",
    category: "Bedroom",
    subcategory: "",
    mrp: 40000,
    offer: 0,
    offer_type: "Percentage",
    offer_price: 40000,
    selling_price: 40000,
    total_stock: 4,
    rating: 5,
    status: "Active",
    product_data: JSON.stringify(productData),
    available_stock: 4,
  };
  const service = createProductService({
    async execute() {
      return [[row]];
    },
  });

  const product = await service.getPublicById(8);

  assert.deepEqual(product.variants.map(({ material, selling_price }) => ({ material, selling_price })), [
    { material: "Teak wood", selling_price: 40000 },
    { material: "Normal wood", selling_price: 26000 },
  ]);
});

test("admin product details read dedicated wood MRP columns", async () => {
  const row = {
    id: 8,
    product_code: "BED-08",
    name: "Wood bed",
    category: "Bedroom",
    subcategory: "",
    mrp: 40000,
    teak_mrp: "40000.00",
    normal_wood_mrp: "26000.00",
    offer: 0,
    offer_type: "Percentage",
    offer_price: 40000,
    selling_price: 40000,
    total_stock: 4,
    rating: 5,
    status: "Active",
    product_data: JSON.stringify({}),
    available_stock: 4,
  };
  const service = createProductService({
    async execute() {
      return [[row]];
    },
  });

  const product = await service.getById(8);

  assert.equal(product.teak_mrp, 40000);
  assert.equal(product.normal_wood_mrp, 26000);
});

test("product creation writes both wood MRPs to dedicated database columns", async () => {
  let insertedValues;
  const connection = {
    async beginTransaction() {},
    async execute(query, values) {
      if (query.includes("INSERT INTO products")) {
        insertedValues = values;
        return [{ insertId: 13 }];
      }
      if (query.includes("SELECT p.id, p.name, p.product_code")) {
        return [[{
          id: 13,
          name: "Wood dining table",
          product_code: "TABLE-13",
          total_stock: 0,
          available_stock: 0,
          minimum_stock: 5,
          stock_type: "Ready-Made Furniture",
          deduction_rule: "deduct",
        }]];
      }
      return [{ insertId: 1, affectedRows: 1 }];
    },
    async commit() {},
    async rollback() {},
    release() {},
  };
  const pool = {
    async execute(query) {
      if (query.includes("SELECT id") && query.includes("FROM products")) return [[]];
      return [[{
        id: 13,
        product_code: "TABLE-13",
        name: "Wood dining table",
        category: "Dining Room",
        subcategory: "",
        mrp: 30000,
        teak_mrp: insertedValues[5],
        normal_wood_mrp: insertedValues[6],
        offer: 0,
        offer_type: "Fixed Amount",
        offer_price: 30000,
        selling_price: 30000,
        total_stock: 10,
        available_stock: 10,
        rating: 5,
        status: "Active",
        product_data: insertedValues[14],
      }]];
    },
    async getConnection() {
      return connection;
    },
  };
  const service = createProductService(pool);

  const product = await service.create({
    product_code: "TABLE-13",
    name: "Wood dining table",
    category: "Dining Room",
    subcategory: "",
    mrp: 30000,
    teak_mrp: 30000,
    normal_wood_mrp: 17500,
    offer: 0,
    offer_type: "Fixed Amount",
    offer_price: 30000,
    selling_price: 30000,
    total_stock: 10,
    rating: 5,
    status: "Active",
    data: {
      url_slug: "wood-dining-table",
      variants: [
        { material: "Teak Wood", mrp: 30000 },
        { material: "Normal Wood", mrp: 17500 },
      ],
    },
  });

  assert.equal(insertedValues[5], 30000);
  assert.equal(insertedValues[6], 17500);
  assert.equal(product.teak_mrp, 30000);
  assert.equal(product.normal_wood_mrp, 17500);
});

test("product listing returns the fetched minimum and maximum product rates", async () => {
  let executeCount = 0;
  const pool = {
    async execute() {
      executeCount += 1;
      if (executeCount === 1) return [[]];
      if (executeCount === 2) return [[{ total: 0 }]];
      return [[{
        total: 0,
        active: 0,
        outOfStock: 0,
        lowStock: 0,
        minRate: "12500.00",
        maxRate: "75000.00",
      }]];
    },
  };

  const service = createProductService(pool);
  const result = await service.list({ page: 1, limit: 12, status: "All" });

  assert.deepEqual(result.priceRange, { min: 12500, max: 75000 });
});

test("product listing filters by minimum offer percentage for fixed and percentage offers", async () => {
  const queries = [];
  const pool = {
    async execute(query, values = []) {
      queries.push({ query, values });
      if (query.includes("COUNT(*) AS total")) return [[{ total: 0 }]];
      if (query.includes("AS minRate")) {
        return [[{ total: 0, active: 0, outOfStock: 0, lowStock: 0, minRate: null, maxRate: null }]];
      }
      return [[]];
    },
  };
  const service = createProductService(pool);

  await service.list({ page: 1, limit: 12, status: "All", minOffer: 20 });

  assert.match(queries[0].query, /p\.offer_type = 'Percentage'/);
  assert.match(queries[0].query, /p\.offer_type = 'Fixed Amount'/);
  assert.deepEqual(queries[0].values, [20, 12, 0]);
});
