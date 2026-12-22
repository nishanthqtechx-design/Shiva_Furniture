const test = require("node:test");
const assert = require("node:assert/strict");
const { createProductService } = require("./productService");

function createMockPool() {
  const queries = [];
  return {
    queries,
    pool: {
      async execute(sql, parameters = []) {
        queries.push({ sql, parameters });
        if (sql.includes("COUNT(*) AS total FROM products p")) {
          return [[{ total: 0 }]];
        }
        if (sql.includes("SELECT COUNT(*) AS total,")) {
          return [[{ total: 0, active: 0, outOfStock: 0, lowStock: 0 }]];
        }
        return [[]];
      },
    },
  };
}

test("filters inventory results by low and out-of-stock levels", async () => {
  for (const [status, expectedClause] of [
    [
      "Low Stock",
      "COALESCE(ps.available_stock, p.total_stock) > 0 AND COALESCE(ps.available_stock, p.total_stock) <= COALESCE(ps.minimum_stock, 5)",
    ],
    ["Out of Stock", "COALESCE(ps.available_stock, p.total_stock) <= 0"],
  ]) {
    const { pool, queries } = createMockPool();
    await createProductService(pool).list({
      page: 1,
      limit: 10,
      status,
      excludeComboProducts: true,
    });

    assert.ok(queries[0].sql.includes(expectedClause));
    assert.match(queries[0].sql, /product_data, '\$\.product_type'/);
  }
});

test("filters inventory results by product status", async () => {
  const { pool, queries } = createMockPool();
  await createProductService(pool).list({
    page: 1,
    limit: 10,
    status: "Inactive",
  });

  assert.match(queries[0].sql, /p\.status = \?/);
  assert.equal(queries[0].parameters[0], "Inactive");
});

test("returns only customer-facing fields for active public product details", async () => {
  const productRow = {
    id: 12,
    product_code: "QF-2026-00012",
    name: "Walnut Bed",
    category: "Bedroom",
    subcategory: "Beds",
    mrp: 50000,
    offer: 10,
    offer_type: "Percentage",
    offer_price: 45000,
    selling_price: 45000,
    total_stock: 6,
    rating: 4.5,
    status: "Active",
    product_data: {
      image: "bed.jpg",
      description: "Solid wood bed",
      material_type: "Solid Wood",
      variants: [{
        color: "Walnut",
        stock: 3,
        selling_price: 45000,
        supplier_cost: 20000,
      }],
      supplier_notes: "Internal supplier information",
    },
    available_stock: 4,
    reserved_stock: 1,
    damaged_stock: 1,
    minimum_stock: 5,
    stock_type: "Ready-Made Furniture",
    deduction_rule: "deduct",
  };
  const pool = {
    async execute() {
      return [[productRow]];
    },
  };

  const product = await createProductService(pool).getPublicById(12);

  assert.equal(product.name, "Walnut Bed");
  assert.equal(product.total_stock, 4);
  assert.equal(product.description, "Solid wood bed");
  assert.equal(product.supplier_notes, undefined);
  assert.equal(product.reserved_stock, undefined);
  assert.equal(product.stock_type, undefined);
  assert.deepEqual(product.variants, [{
    color: "Walnut",
    stock: 3,
    selling_price: 45000,
  }]);
});

test("does not return inactive products from the public product detail service", async () => {
  const pool = {
    async execute() {
      return [[{
        id: 13,
        product_code: "QF-2026-00013",
        name: "Unpublished Bed",
        category: "Bedroom",
        mrp: 50000,
        offer: 0,
        offer_type: "Percentage",
        offer_price: 50000,
        selling_price: 50000,
        total_stock: 5,
        rating: 5,
        status: "Draft",
        product_data: {},
        available_stock: 5,
      }]];
    },
  };

  const product = await createProductService(pool).getPublicById(13);

  assert.equal(product, null);
});
