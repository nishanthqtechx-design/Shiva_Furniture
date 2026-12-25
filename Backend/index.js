const path = require("node:path");
const fs = require("node:fs");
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
app.get(/^\/shop\/?$/, (request, response) => {
  const queryIndex = request.originalUrl.indexOf("?");
  const query = queryIndex === -1 ? "" : request.originalUrl.slice(queryIndex);
  response.redirect(302, `/#/shop${query}`);
});
app.use("/uploads", express.static(path.join(__dirname, "uploads"), {
  dotfiles: "deny",
  index: false,
  maxAge: "1y",
  immutable: true,
}));
app.get("/robots.txt", (request, response) => {
  response.type("text/plain").send(
    "User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /account\nDisallow: /checkout\nDisallow: /login\nDisallow: /register\n\nSitemap: https://shivafurnitures.com/sitemap.xml\n",
  );
});

app.get("/sitemap.xml", async (request, response, next) => {
  try {
    const entries = await productService.getSeoEntries();
    const escapeXml = (value) => String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const staticUrls = [
      ["https://shivafurnitures.com/", "weekly", "1.0"],
      ["https://shivafurnitures.com/shop", "daily", "0.9"],
      ["https://shivafurnitures.com/about", "monthly", "0.6"],
      ["https://shivafurnitures.com/contactus", "monthly", "0.6"],
      ["https://shivafurnitures.com/privacy-policy", "yearly", "0.3"],
    ];
    const urls = [
      ...staticUrls.map(([loc, changefreq, priority]) =>
        `  <url><loc>${escapeXml(loc)}</loc><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`),
      ...entries.map((entry) => {
        const slug = entry.slug || String(entry.id);
        const lastmod = entry.updatedAt
          ? new Date(entry.updatedAt).toISOString().split("T")[0]
          : "";
        return `  <url><loc>${escapeXml(`https://shivafurnitures.com/products/${encodeURIComponent(slug)}`)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}<changefreq>weekly</changefreq><priority>0.8</priority></url>`;
      }),
    ];
    response.type("application/xml").send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
    );
  } catch (error) {
    return next(error);
  }
});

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

const frontendDist = [
  path.resolve(__dirname, "../Frontend/dist"),
  path.resolve(__dirname, "public"),
].find((directory) => fs.existsSync(path.join(directory, "index.html")));

if (frontendDist) {
  app.use(express.static(frontendDist, {
    dotfiles: "deny",
    index: false,
  }));

  app.use(async (request, response, next) => {
    if (request.method !== "GET" ||
        request.path.startsWith("/api") ||
        request.path.startsWith("/uploads")) {
      return next();
    }

    const accept = request.get("accept") || "";
    if (!accept.includes("text/html")) return next();

    try {
      const indexPath = path.join(frontendDist, "index.html");
      let html = fs.readFileSync(indexPath, "utf8");
      const pageMetadata = {
        "/shop": ["Shop Furniture Online in Tamil Nadu | Shiva Furnitures", "Explore sofas, beds, dining furniture, chairs and more with furniture delivery across Tamil Nadu."],
        "/combo": ["Furniture Combo Offers in Tamil Nadu | Shiva Furnitures", "Browse furniture combo offers from Shiva Furnitures, with product delivery available across Tamil Nadu."],
        "/about": ["About Shiva Furnitures | Furniture in Tamil Nadu", "Learn about Shiva Furnitures and our collection of furniture for homes across Tamil Nadu."],
        "/contactus": ["Contact Shiva Furnitures | Furniture Enquiries", "Contact Shiva Furnitures for product, order and furniture delivery enquiries across Tamil Nadu."],
        "/privacy-policy": ["Privacy Policy | Shiva Furnitures", "Read the Shiva Furnitures privacy policy and learn how we handle customer information."],
      };
      const page = pageMetadata[request.path.replace(/\/+$/, "")];
      if (page) {
        const [title, description] = page;
        const canonical = `https://shivafurnitures.com${request.path.replace(/\/+$/, "")}`;
        html = html
          .replace(/<title>.*?<\/title>/is, `<title>${title}</title>`)
          .replace(/<link rel="canonical" href="[^"]*" \/>/i, `<link rel="canonical" href="${canonical}" />`)
          .replace(/<meta name="description" content="[^"]*" \/>/i, `<meta name="description" content="${description}" />`)
          .replace(/<meta property="og:title" content="[^"]*" \/>/i, `<meta property="og:title" content="${title}" />`)
          .replace(/<meta property="og:description" content="[^"]*" \/>/i, `<meta property="og:description" content="${description}" />`)
          .replace(/<meta property="og:url"[^>]*>/i, `<meta property="og:url" content="${canonical}" />`);
      }

      const productMatch = request.path.match(/^\/products\/([^/]+)\/?$/);
      if (productMatch) {
        const identifier = decodeURIComponent(productMatch[1]);
        const product = /^\d+$/.test(identifier)
          ? await productService.getPublicById(Number(identifier))
          : await productService.getPublicBySlug(identifier);

        if (product) {
          const title = String(product.meta_title || `${product.name} | Shiva Furnitures`).slice(0, 70);
          const description = String(product.meta_description || product.description || `Buy ${product.name} from Shiva Furnitures with delivery across Tamil Nadu.`)
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 160);
          const canonical = `https://shivafurnitures.com/products/${encodeURIComponent(product.url_slug || product.id)}`;
          const imageValue = Array.isArray(product.images) && product.images.length
            ? product.images[0]
            : product.image;
          const image = typeof imageValue === "string" && imageValue
            ? (imageValue.startsWith("http") ? imageValue : `https://shivafurnitures.com${imageValue.startsWith("/") ? "" : "/"}${imageValue}`)
            : "https://shivafurnitures.com/images/shiva-furnitures-logo-transparent.webp";
          const price = Number(product.offer_price ?? product.selling_price ?? product.mrp) || 0;
          const availability = Number(product.total_stock) > 0
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock";
          const escapeHtml = (value) => String(value)
            .replace(/&/g, "&amp;")
            .replace(/"/g, "&quot;")
            .replace(/</g, "&lt;");
          const jsonLd = JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.name,
            description,
            image,
            sku: product.product_code || undefined,
            brand: { "@type": "Brand", name: product.brand || "Shiva Furnitures" },
            category: product.category,
            offers: {
              "@type": "Offer",
              url: canonical,
              priceCurrency: "INR",
              price,
              availability,
              itemCondition: "https://schema.org/NewCondition",
              areaServed: { "@type": "State", name: "Tamil Nadu" },
            },
          }).replace(/</g, "\\u003c");
          const breadcrumbLd = JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "https://shivafurnitures.com/" },
              { "@type": "ListItem", position: 2, name: "Shop", item: "https://shivafurnitures.com/shop" },
              { "@type": "ListItem", position: 3, name: product.name, item: canonical },
            ],
          }).replace(/</g, "\\u003c");
          html = html
            .replace(/<title>.*?<\/title>/is, `<title>${escapeHtml(title)}</title>`)
            .replace(/<link rel="canonical" href="[^"]*" \/>/i, `<link rel="canonical" href="${canonical}" />`)
            .replace(/<meta name="description" content="[^"]*" \/>/i, `<meta name="description" content="${escapeHtml(description)}" />`)
            .replace(/<meta property="og:title" content="[^"]*" \/>/i, `<meta property="og:title" content="${escapeHtml(title)}" />`)
            .replace(/<meta property="og:description" content="[^"]*" \/>/i, `<meta property="og:description" content="${escapeHtml(description)}" />`)
            .replace(/<meta property="og:image" content="[^"]*" \/>/i, `<meta property="og:image" content="${escapeHtml(image)}" />`)
            .replace(/<meta property="og:url"[^>]*>/i, "")
            .replace("</head>", `    <meta property="og:url" content="${canonical}" />\n    <meta property="product:brand" content="${escapeHtml(product.brand || "Shiva Furnitures")}" />\n    <meta property="product:price:amount" content="${price}" />\n    <meta property="product:price:currency" content="INR" />\n    <script type="application/ld+json">${jsonLd}</script>\n    <script type="application/ld+json">${breadcrumbLd}</script>\n  </head>`);
        } else {
          response.status(404);
          html = html
            .replace(/<title>.*?<\/title>/is, "<title>Product not found | Shiva Furnitures</title>")
            .replace(/<meta name="robots" content="[^"]*" \/>/i, '<meta name="robots" content="noindex, nofollow" />');
        }
      }
      return response.type("html").send(html);
    } catch (error) {
      return next(error);
    }
  });
}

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
    await categoryService.migrateLegacyImages();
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
