const assert = require("node:assert/strict");
const test = require("node:test");
const {
  calculateProductVariantPrice,
  findProductVariant,
  getVariantOptionLabel,
} = require("../src/modules/productVariant");

test("material-only variants retain separate prices through selection", () => {
  const product = {
    selling_price: 26000,
    variants: [
      { material: "Teak wood", mrp: 40000, offer: 0, offer_type: "Percentage" },
      { material: "Normal wood", mrp: 26000, offer: 0, offer_type: "Percentage" },
    ],
  };

  const selected = findProductVariant(product.variants, "Normal wood", "");

  assert.equal(getVariantOptionLabel(selected), "Normal wood");
  assert.equal(calculateProductVariantPrice(product, selected), 26000);
  assert.equal(calculateProductVariantPrice(product, product.variants[0]), 40000);
});

test("variant selection distinguishes materials sharing the same colour", () => {
  const variants = [
    { color: "Natural", material: "Teak wood", size: "Queen", selling_price: 40000 },
    { color: "Natural", material: "Normal wood", size: "Queen", selling_price: 26000 },
  ];

  const selected = findProductVariant(variants, "Natural · Normal wood", "Queen");

  assert.equal(selected, variants[1]);
  assert.equal(getVariantOptionLabel(selected), "Natural · Normal wood");
});
