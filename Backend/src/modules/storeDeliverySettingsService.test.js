const test = require("node:test");
const assert = require("node:assert/strict");
const {
  calculateDeliveryCharge,
  createStoreDeliverySettingsService,
} = require("./storeDeliverySettingsService");

const settings = {
  base_delivery_charge: 50,
  free_delivery_minimum: 1000,
  per_km_charge: 10,
  max_delivery_distance: 20,
  delivery_area: "Custom radius",
  express_delivery: true,
  express_charge: 75,
  estimated_delivery: "1-2 business days",
  store_latitude: 13,
  store_longitude: 80,
};

function longitudeForDistanceKm(distanceKm) {
  return distanceKm / 6371 * 180 / Math.PI;
}

test("uses the configured per-kilometre rate without adding the configured base fee", () => {
  const charge = calculateDeliveryCharge(settings, {
    fulfillmentType: "Delivery",
    subtotal: 500,
    latitude: 13.1,
    longitude: 80.1,
  });

  assert.equal(charge.delivery_distance_km, 15.52);
  assert.equal(charge.delivery_charge, 155.2);
  assert.equal(charge.express_delivery, false);
});

test("preserves decimal distances and applies the configured rate", () => {
  for (const [distanceKm, expectedCharge] of [
    [2.5, 62.5],
    [3.75, 93.75],
    [8.25, 206.25],
  ]) {
    const charge = calculateDeliveryCharge(
      { ...settings, store_latitude: 0, store_longitude: 0, per_km_charge: 25 },
      {
        fulfillmentType: "Delivery",
        latitude: 0,
        longitude: longitudeForDistanceKm(distanceKm),
      },
    );

    assert.equal(charge.delivery_distance_km, distanceKm);
    assert.equal(charge.delivery_charge, expectedCharge);
  }

  const updatedRate = calculateDeliveryCharge(
    { ...settings, store_latitude: 0, store_longitude: 0, per_km_charge: 12.5 },
    {
      fulfillmentType: "Delivery",
      latitude: 0,
      longitude: longitudeForDistanceKm(2.5),
    },
  );
  assert.equal(updatedRate.delivery_charge, 31.25);
});

test("waives the distance charge when the discounted subtotal reaches the threshold", () => {
  const charge = calculateDeliveryCharge({ ...settings, store_latitude: 0, store_longitude: 0 }, {
    fulfillmentType: "Delivery",
    subtotal: 1200,
    discountAmount: 200,
    expressDelivery: true,
    latitude: 0,
    longitude: longitudeForDistanceKm(1),
  });

  assert.deepEqual(charge, {
    delivery_charge: 75,
    delivery_distance_km: 1,
    express_delivery: true,
  });
});

test("applies the configured ₹50,000 free-delivery minimum at the amount boundary", () => {
  const freeDeliverySettings = {
    ...settings,
    free_delivery_minimum: 50000,
    per_km_charge: 25,
    store_latitude: 0,
    store_longitude: 0,
  };
  const coordinates = {
    latitude: 0,
    longitude: longitudeForDistanceKm(1),
    fulfillmentType: "Delivery",
  };

  assert.equal(calculateDeliveryCharge(freeDeliverySettings, {
    ...coordinates,
    subtotal: 50100,
    discountAmount: 100,
  }).delivery_charge, 0);
  assert.equal(calculateDeliveryCharge(freeDeliverySettings, {
    ...coordinates,
    subtotal: 50099.99,
    discountAmount: 100,
  }).delivery_charge, 25);
});

test("requires customer coordinates and rejects out-of-range GPS locations", () => {
  assert.throws(
    () => calculateDeliveryCharge(settings, { fulfillmentType: "Delivery" }),
    { status: 400, message: "Select or enable your delivery location before checkout." },
  );
  assert.throws(
    () => calculateDeliveryCharge(settings, {
      fulfillmentType: "Delivery",
      subtotal: 500,
      latitude: 14,
      longitude: 80,
    }),
    { status: 400, message: "Delivery is available only within 20 km." },
  );
});

test("persists and normalizes delivery settings", async () => {
  let executed;
  const service = createStoreDeliverySettingsService({
    async execute(sql, values) {
      executed = { sql, values };
      return [{ affectedRows: 1 }, []];
    },
  });
  const input = {
    baseDeliveryCharge: 25,
    freeDeliveryMinimum: 5000,
    perKmCharge: 3.5,
    maxDeliveryDistance: 30,
    deliveryArea: "City",
    expressDelivery: true,
    expressCharge: 100,
    estimatedDelivery: "Next day",
    storeLatitude: 13.08,
    storeLongitude: 80.27,
  };

  assert.deepEqual(await service.updateSettings(input), {
    base_delivery_charge: 25,
    free_delivery_minimum: 5000,
    per_km_charge: 3.5,
    max_delivery_distance: 30,
    delivery_area: "City",
    express_delivery: true,
    express_charge: 100,
    estimated_delivery: "Next day",
    store_latitude: 13.08,
    store_longitude: 80.27,
  });
  assert.match(executed.sql, /INSERT INTO store_delivery_settings/);
  assert.deepEqual(executed.values, [25, 5000, 3.5, 30, "City", 1, 100, "Next day", 13.08, 80.27]);
});
