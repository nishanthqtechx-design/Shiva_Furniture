import { test } from "node:test";
import assert from "node:assert/strict";
import { parseProductImportFile } from "./productSpreadsheet.js";

test("product import accepts a single optional wood MRP and derives the default", async () => {
  const file = {
    name: "products.csv",
    async text() {
      return "Product Name,Category,Teak Wood MRP\nWood chair,Living Room,30000";
    },
  };

  const [row] = await parseProductImportFile(file);

  assert.deepEqual(row.errors, []);
  assert.equal(row.payload.mrp, 30000);
  assert.deepEqual(
    row.payload.variants.map(({ material, mrp }) => ({ material, mrp })),
    [{ material: "Teak Wood", mrp: 30000 }],
  );
});

test("product import permits blank optional wood MRPs when default MRP is provided", async () => {
  const file = {
    name: "products.csv",
    async text() {
      return "Product Name,Category,MRP,Teak Wood MRP,Normal Wood MRP\nWood chair,Living Room,20000,,";
    },
  };

  const [row] = await parseProductImportFile(file);

  assert.deepEqual(row.errors, []);
  assert.equal(row.payload.mrp, 20000);
  assert.equal(row.payload.variants, undefined);
});
