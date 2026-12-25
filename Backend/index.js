const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const cors = require("cors");
const express = require("express");
const { createPool, initializeDatabase } = require("./src/modules/db");
const { createAuthService } = require("./src/modules/authService");
const { createUserAddressService } = require("./src/modules/userAddressService");
const { createAuthController } = require("./src/controllers/authController");
const { createFavoriteController } = require("./src/controllers/favoriteController");
const { createCartController } = require("./src/controllers/cartController");
const { createSystemController } = require("./src/controllers/systemController");
const { createCategoryController } = require("./src/controllers/categoryController");
const { createProductController } = require("./src/controllers/productController");
const { createComboController } = require("./src/controllers/comboController");
const { createOrderController } = require("./src/controllers/orderController");
const { createBannerController, createPublicBannerController } = require("./src/controllers/bannerController");
const { createDashboardController } = require("./src/controllers/dashboardController");
const { createReportsController } = require("./src/controllers/reportsController");
const { createReviewController } = require("./src/controllers/reviewController");
const { createYoutubeVideoController } = require("./src/controllers/youtubeVideoController");
const { createCouponController } = require("./src/controllers/couponController");
const { createOfferController } = require("./src/controllers/offerController");
const { createDealerController } = require("./src/controllers/dealerController");
const { createInvoiceController } = require("./src/controllers/invoiceController");
const { createStockController } = require("./src/controllers/stockController");
const { createStoreTaxSettingsController } = require("./src/controllers/storeTaxSettingsController");
const { createStoreDeliverySettingsController } = require("./src/controllers/storeDeliverySettingsController");
const { createCodeSettingsController } = require("./src/controllers/codeSettingsController");
const { createInvoiceProductController } = require("./src/controllers/invoiceProductController");
const { createUserController } = require("./src/controllers/userController");
const { createUploadController } = require("./src/controllers/uploadController");
const { createCategoryService } = require("./src/modules/categoryService");
const { createProductService } = require("./src/modules/productService");
const { createComboService } = require("./src/modules/comboService");
const { createOrderService } = require("./src/modules/orderService");
const { createRazorpayService } = require("./src/modules/razorpayService");
const { createBannerService } = require("./src/modules/bannerService");
const { createDashboardService } = require("./src/modules/dashboardService");
const { createReportsService } = require("./src/modules/reportsService");
const { createReviewService } = require("./src/modules/reviewService");
const { createYoutubeVideoService } = require("./src/modules/youtubeVideoService");
const { createCouponService } = require("./src/modules/couponService");
const { createOfferService } = require("./src/modules/offerService");
const { createDealerService } = require("./src/modules/dealerService");
const { createInvoiceService } = require("./src/modules/invoiceService");
const { createStockService } = require("./src/modules/stockService");
const { createStoreTaxSettingsService } = require("./src/modules/storeTaxSettingsService");
const { createStoreDeliverySettingsService } = require("./src/modules/storeDeliverySettingsService");
const { createCodeSettingsService } = require("./src/modules/codeSettingsService");
const { createInvoiceProductService } = require("./src/modules/invoiceProductService");
const { createFavoriteService } = require("./src/modules/favoriteService");
const { createCartService } = require("./src/modules/cartService");
const createAuthRouter = require("./src/routers/authRouter");
const createSystemRouter = require("./src/routers/systemRouter");
const createCategoryRouter = require("./src/routers/categoryRouter");
const createProductRouter = require("./src/routers/productRouter");
const createComboRouter = require("./src/routers/comboRouter");
const createOrderRouter = require("./src/routers/orderRouter");
const createBannerRouter = require("./src/routers/bannerRouter");
const createDashboardRouter = require("./src/routers/dashboardRouter");
const createReportsRouter = require("./src/routers/reportsRouter");
const createReviewRouter = require("./src/routers/reviewRouter");
const createYoutubeVideoRouter = require("./src/routers/youtubeVideoRouter");
const createCouponRouter = require("./src/routers/couponRouter");
const createOfferRouter = require("./src/routers/offerRouter");
const { createPublicBannerRouter } = require("./src/routers/bannerRouter");
const createUserRouter = require("./src/routers/userRouter");
const createDealerRouter = require("./src/routers/dealerRouter");
const createInvoiceRouter = require("./src/routers/invoiceRouter");
const createStockRouter = require("./src/routers/stockRouter");
const createStoreTaxSettingsRouter = require("./src/routers/storeTaxSettingsRouter");
const createStoreDeliverySettingsRouter = require("./src/routers/storeDeliverySettingsRouter");
const createCodeSettingsRouter = require("./src/routers/codeSettingsRouter");
const createInvoiceProductRouter = require("./src/routers/invoiceProductRouter");
const createFavoriteRouter = require("./src/routers/favoriteRouter");
const createCartRouter = require("./src/routers/cartRouter");
const createUploadRouter = require("./src/routers/uploadRouter");
const { requireApiAuthentication } = require("./src/middleware/auth");

const port = Number(process.env.PORT || 5000);
const categoryOwnerUserId = "0af825ec-57bc-4be2-b60a-51c1d301071e";

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT value: ${process.env.PORT}`);
}

const pool = createPool();
const app = express();
let startupState = "initializing";
const authService = createAuthService(pool);
const userAddressService = createUserAddressService(pool);
const authController = createAuthController(authService);
const codeSettingsService = createCodeSettingsService(pool);
const categoryService = createCategoryService(pool, codeSettingsService);
const productService = createProductService(pool, codeSettingsService);
const comboService = createComboService(pool, codeSettingsService);
const orderService = createOrderService(pool, codeSettingsService);
const razorpayService = createRazorpayService();
const bannerService = createBannerService(pool, codeSettingsService);
const dashboardService = createDashboardService(pool);
const reportsService = createReportsService(pool);
const reviewService = createReviewService(pool, codeSettingsService);
const youtubeVideoService = createYoutubeVideoService(pool, codeSettingsService);
const couponService = createCouponService(pool, codeSettingsService);
const offerService = createOfferService(pool, codeSettingsService);
const dealerService = createDealerService(pool, codeSettingsService);
const stockService = createStockService(pool);
const storeTaxSettingsService = createStoreTaxSettingsService(pool);
const storeDeliverySettingsService = createStoreDeliverySettingsService(pool);
const invoiceService = createInvoiceService(pool, stockService, codeSettingsService);
const invoiceProductService = createInvoiceProductService(pool);
const favoriteService = createFavoriteService(pool);
const favoriteController = createFavoriteController(favoriteService);
const cartService = createCartService(pool);
const cartController = createCartController(cartService);
const systemController = createSystemController(pool, () => startupState);
const categoryController = createCategoryController(categoryService);
const productController = createProductController(productService);
const comboController = createComboController(comboService);
const orderController = createOrderController(
  orderService,
  cartService,
  razorpayService,
  storeTaxSettingsService,
  couponService,
  storeDeliverySettingsService,
);
const bannerController = createBannerController(bannerService);
const publicBannerController = createPublicBannerController(bannerService);
const dashboardController = createDashboardController(dashboardService);
const reportsController = createReportsController(reportsService);
const reviewController = createReviewController(reviewService);
const youtubeVideoController = createYoutubeVideoController(youtubeVideoService);
const couponController = createCouponController(couponService);
const offerController = createOfferController(offerService);
const dealerController = createDealerController(dealerService);
const invoiceController = createInvoiceController(invoiceService);
const stockController = createStockController(stockService);
const storeTaxSettingsController = createStoreTaxSettingsController(storeTaxSettingsService);
const storeDeliverySettingsController = createStoreDeliverySettingsController(storeDeliverySettingsService);
const codeSettingsController = createCodeSettingsController(codeSettingsService);
const invoiceProductController = createInvoiceProductController(invoiceProductService);
const userController = createUserController(authService, userAddressService);
const uploadController = createUploadController(authService);

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads"), {
  dotfiles: "deny",
  index: false,
  maxAge: "1y",
  immutable: true,
}));
app.use(createSystemRouter(systemController));
app.use("/api/auth", createAuthRouter(authController));
app.use("/api", requireApiAuthentication);
app.use("/api/categories", createCategoryRouter(categoryController));
app.use("/api/products", createProductRouter(productController));
app.use("/api/combos", createComboRouter(comboController));
app.use("/api/favorites", createFavoriteRouter(favoriteController));
app.use("/api/cart", createCartRouter(cartController));
app.use("/api/coupons", createCouponRouter(couponController));
app.use("/api/offers", createOfferRouter(offerController));
app.use("/api/orders", createOrderRouter(orderController));
app.use("/api/dashboard", createDashboardRouter(dashboardController));
app.use("/api/reports", createReportsRouter(reportsController));
app.use("/api/banners", createPublicBannerRouter(publicBannerController));
app.use("/api/banners", createBannerRouter(bannerController));
app.use("/api/admin/banners", createBannerRouter(bannerController));
app.use("/api/reviews", createReviewRouter(reviewController));
app.use("/api/admin/content/youtube-videos", createYoutubeVideoRouter(youtubeVideoController));
app.use("/api/dealers", createDealerRouter(dealerController));
app.use("/api/invoices", createInvoiceRouter(invoiceController));
app.use("/api/stock", createStockRouter(stockController));
app.use("/api/settings", createStoreDeliverySettingsRouter(storeDeliverySettingsController));
app.use("/api/settings", createStoreTaxSettingsRouter(storeTaxSettingsController));
app.use("/api", createCodeSettingsRouter(codeSettingsController));
app.use("/api/invoice-products", createInvoiceProductRouter(invoiceProductController));
app.use("/api/users", createUserRouter(userController));
app.use("/api/auth/users", createUserRouter(userController));
app.use("/api", createUploadRouter(uploadController));

app.use(systemController.handleError);

async function start() {
  app.listen(port, () => {
    console.log(`Backend listening on http://localhost:${port}`);
  });

  try {
    await initializeDatabase(pool);
    await categoryService.migrateCodesToSettings();
    await categoryService.seedDefaults();
    await categoryService.assignExistingToUser(categoryOwnerUserId);
    await productService.seedFurnitureProducts();
    startupState = "ready";
    console.log("Backend initialization completed (database connected).");
  } catch (error) {
    startupState = "failed";
    console.error("Could not initialize the configured MySQL database:", error);
  }
}

const isPassengerProcess = Boolean(process.env.PASSENGER_APP_ENV || process.env.PASSENGER_APP_ROOT);

if (require.main === module || isPassengerProcess) {
  start();
}

module.exports = { app, start };
