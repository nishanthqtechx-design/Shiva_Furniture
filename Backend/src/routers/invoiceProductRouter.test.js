const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const createInvoiceProductRouter = require("./invoiceProductRouter");
const { createInvoiceProductController } = require("../controllers/invoiceProductController");

test("export routes bind each requested format to its controller handler", async (t) => {
  const secret = "invoice-product-router-test-secret";
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = secret;
  const formats = [];
  const app = express();
  app.use("/api/invoice-products", createInvoiceProductRouter(createInvoiceProductController({
    async exportRows() {
      return [{ id: 1 }];
    },
    async makeExport(rows, format) {
      assert.deepEqual(rows, [{ id: 1 }]);
      formats.push(format);
      return Buffer.from(format);
    },
  })));
  const server = app.listen(0, "127.0.0.1");
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });
  await new Promise((resolve) => server.once("listening", resolve));

  const token = jwt.sign({ role: "admin", user_id: "admin-user" }, secret);
  const headers = { authorization: `Bearer ${token}` };
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/invoice-products/export`;

  const excel = await fetch(`${baseUrl}/excel`, { headers });
  assert.equal(excel.status, 200);
  assert.match(excel.headers.get("content-type"), /spreadsheetml/);
  assert.equal(Buffer.from(await excel.arrayBuffer()).toString(), "excel");

  const csv = await fetch(`${baseUrl}/csv`, { headers });
  assert.equal(csv.status, 200);
  assert.match(csv.headers.get("content-type"), /text\/csv/);
  assert.equal(Buffer.from(await csv.arrayBuffer()).toString(), "csv");
  assert.deepEqual(formats, ["excel", "csv"]);
});
