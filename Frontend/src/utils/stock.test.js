import { test } from "node:test";
import assert from "node:assert/strict";
import { getProductVariantMrp, getProductVariantPrice } from "./productVariants.js";
import { getDefaultProductVariantSelection } from "./stock.js";

test("Teak Wood is selected by default and Normal Wood selection uses its own price", () => {
  const normalWood = {
    material: "Normal Wood",
    mrp: 17500,
    selling_price: 17500,
    stock: 5,
  };
  const teakWood = {
    material: "Teak Wood",
    mrp: 30000,
    selling_price: 27000,
    stock: 5,
  };
  const product = {
    mrp: 30000,
    selling_price: 27000,
    total_stock: 10,
    variants: [normalWood, teakWood],
  };

  const selection = getDefaultProductVariantSelection(product);

  assert.equal(selection.variant, teakWood);
  assert.equal(selection.variantIndex, 1);
  assert.equal(getProductVariantMrp(product, selection.variant), 30000);
  assert.equal(getProductVariantPrice(product, selection.variant), 27000);
  assert.equal(getProductVariantMrp(product, normalWood), 17500);
  assert.equal(getProductVariantPrice(product, normalWood), 17500);
});
