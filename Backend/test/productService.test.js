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
