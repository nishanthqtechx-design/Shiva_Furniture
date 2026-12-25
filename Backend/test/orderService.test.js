const assert = require("node:assert/strict");
const test = require("node:test");
const { createOrderService } = require("../src/modules/orderService");

test("order details recover a missing item image from stored product data", async () => {
  const orderRow = {
    id: 22,
    order_id: "SH-ORD-022",
    total_amount: 2500,
    subtotal: 2500,
    express_delivery: 0,
  };
  const itemRow = {
    id: 1,
    order_id: 22,
    product_id: 5,
    combo_id: null,
    combo_snapshot: null,
    product_name: "Steel Office Table with Drawer",
    price: 2500,
    quantity: 1,
    total: 2500,
    image: null,
  };
  const pool = {
    async execute(query) {
      if (query.includes("FROM orders")) return [[orderRow]];
      if (query.includes("FROM `address`")) return [[]];
      if (query.includes("FROM order_items")) return [[itemRow]];
      if (query.includes("FROM products")) {
        return [[{
          id: 5,
          name: itemRow.product_name,
          product_data: JSON.stringify({
            images: JSON.stringify(["/uploads/products/steel-table.webp"]),
            main_image_index: 0,
          }),
        }]];
      }
      throw new Error(`Unexpected query: ${query}`);
    },
  };
  const service = createOrderService(pool);

  const order = await service.getById(22);

  assert.equal(order.items[0].image, "/uploads/products/steel-table.webp");
});

test("shipping status accepts blank optional tracking and courier details", async () => {
  const orderRow = {
    id: 22,
    order_id: "SH-ORD-022",
    total_amount: 2500,
    subtotal: 2500,
    express_delivery: 0,
  };
  let updateValues;
  const pool = {
    async execute(query, values = []) {
      if (query.startsWith("SELECT status, tracking_number")) {
        return [[{ status: "Order Placed", tracking_number: null, courier_name: null, shipped_at: null }]];
      }
      if (query.startsWith("UPDATE orders SET")) {
        updateValues = values;
        return [{ affectedRows: 1 }];
      }
      if (query.startsWith("SELECT * FROM orders")) return [[orderRow]];
      if (query.includes("FROM `address`")) return [[]];
      if (query.includes("FROM order_items")) return [[]];
      throw new Error(`Unexpected query: ${query}`);
    },
  };
  const service = createOrderService(pool);

  await service.updateStatus(22, {
    status: "Shipping",
    tracking_number: "",
    courier_name: "",
  });

  assert.deepEqual(updateValues, ["Shipping", null, null, 22]);
});
