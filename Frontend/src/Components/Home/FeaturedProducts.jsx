import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Grid2X2,
  Leaf,
  Sofa,
  Utensils,
} from "lucide-react";
import PageContainer from "../CommenComponents/PageContainer";
import ProductCard from "../Shop/ProductCard";
import { fetchAllHomeProducts } from "./fetchAllHomeProducts";
import { sortInStockFirst } from "./homeProductSorters";
import { getCachedRequest, peekCachedRequest } from "../../utils/requestCache";
import "./FeaturedProducts.css";

function getCategoryIcon(category) {
  const name = category.toLowerCase();
  if (/living|lounge|home decor|sofa/.test(name)) return Sofa;
  if (/bed|bedroom/.test(name)) return BedDouble;
  if (/dining|kitchen/.test(name)) return Utensils;
  if (/outdoor|garden/.test(name)) return Leaf;
  return Armchair;
}

function getCategoryLabel(category) {
  return category.replace(/\s+furniture$/i, "").trim() || category;
}

const FeaturedProducts = () => {
  const cachedProducts = peekCachedRequest("home:featured-products");
  const [products, setProducts] = useState(cachedProducts || []);
  const [loading, setLoading] = useState(!cachedProducts);
  const [error, setError] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [sliderPageCount, setSliderPageCount] = useState(1);
  const sliderRef = useRef(null);
  const isCarouselHovered = useRef(false);
  const isCarouselFocused = useRef(false);

  const requestProducts = useCallback((force = false) => getCachedRequest(
    "home:featured-products",
    async () => {
      const products = await fetchAllHomeProducts({ search: "", status: "All" }, { force });
      return sortInStockFirst(products.filter((product) =>
        product.status === "Active" && product.product_type !== "Combo Product",
      ));
    },
    { force },
  ), []);

  const reloadProducts = useCallback(async () => {
    const products = await requestProducts(true);
    setProducts(products);
    return products;
  }, [requestProducts]);

  useEffect(() => {
    let active = true;
    requestProducts()
      .then((items) => {
        if (active) {
          setProducts(items);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          console.error("Featured products request failed:", requestError);
          setError(requestError.response?.data?.message || requestError.message || "Could not load products.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [requestProducts]);

  const retryProducts = () => {
    setLoading(true);
    setError("");
    reloadProducts()
      .catch((requestError) => {
        console.error("Featured products request failed:", requestError);
        setError(requestError.response?.data?.message || requestError.message || "Could not load products.");
      })
      .finally(() => setLoading(false));
  };

  const categories = useMemo(() => (
    [...new Set(products
      .map((product) => (typeof product.category === "string" ? product.category.trim() : ""))
      .filter(Boolean))]
  ), [products]);

  const visibleProducts = useMemo(() => (
    activeCategory === "all"
      ? products
      : products.filter((product) => String(product.category ?? "").trim() === activeCategory)
  ), [activeCategory, products]);

  const syncSliderPages = useCallback(() => {
    const slider = sliderRef.current;
    if (!slider || !slider.clientWidth) return;
    const firstItem = slider.firstElementChild;
    const gap = Number.parseFloat(window.getComputedStyle(slider).columnGap) || 0;
    const itemWidth = firstItem?.getBoundingClientRect().width || slider.clientWidth;
    const visibleItems = Math.max(1, Math.floor((slider.clientWidth + gap) / (itemWidth + gap)));
    const rawPageCount = Math.max(1, Math.ceil(slider.children.length / visibleItems));
    const pageCount = Math.min(rawPageCount, 5);
    setSliderPageCount(pageCount);
  }, []);

  useEffect(() => {
    const slider = sliderRef.current;
    if (!slider) return undefined;
    syncSliderPages();
    const observer = new ResizeObserver(syncSliderPages);
    observer.observe(slider);
    return () => observer.disconnect();
  }, [activeCategory, syncSliderPages, visibleProducts.length]);

  const selectCategory = (category) => {
    setActiveCategory(category);
  };

  const scrollToProduct = useCallback((direction) => {
    const slider = sliderRef.current;
    if (!slider) return;
    const firstItem = slider.firstElementChild;
    if (!firstItem) return;
    const gap = Number.parseFloat(window.getComputedStyle(slider).columnGap) || 0;
    const itemWidth = firstItem.getBoundingClientRect().width;
    const step = itemWidth + gap;
    if (!step) return;

    const maxScroll = slider.scrollWidth - slider.clientWidth;
    const currentIndex = Math.round(slider.scrollLeft / step);
    const nextIndex = currentIndex + direction;
    const nextScroll = nextIndex * step;

    if (direction > 0 && nextScroll > maxScroll) {
      slider.style.scrollBehavior = "auto";
      slider.scrollTo({ left: 0, behavior: "auto" });
      slider.style.scrollBehavior = "";
      return;
    }

    slider.scrollTo({
      left: direction > 0 ? nextScroll : (nextScroll >= 0 ? nextScroll : maxScroll),
      behavior: "smooth",
    });
  }, []);

  useEffect(() => {
    if (
      loading ||
      error ||
      sliderPageCount < 2 ||
      visibleProducts.length < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      if (
        isCarouselHovered.current ||
        isCarouselFocused.current ||
        document.visibilityState !== "visible"
      ) {
        return;
      }

      scrollToProduct(1);
    }, 2500);

    return () => window.clearInterval(intervalId);
  }, [error, loading, scrollToProduct, sliderPageCount, visibleProducts.length]);

  return (
    <section
      id="featured-products"
      className="featured-products-section"
      onPointerEnter={() => { isCarouselHovered.current = true; }}
      onPointerLeave={() => { isCarouselHovered.current = false; }}
      onFocusCapture={() => { isCarouselFocused.current = true; }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          isCarouselFocused.current = false;
        }
      }}
    >
      <PageContainer className="featured-products-container">
        <div className="featured-products-header">
          <div className="featured-products-intro">
            <p className="featured-products-eyebrow">
              Made for your space
              <span aria-hidden="true" />
            </p>
            <h2 className="featured-products-title">
              Featured <span>Furniture</span>
            </h2>
            <p className="featured-products-subtitle">
              Find your next favourite piece for home with our premium collection.
            </p>
          </div>
          {!loading && !error && (
            <div className="featured-products-header-actions">
              {visibleProducts.length > 1 && sliderPageCount > 1 && (
                <div className="featured-products-controls" aria-label="Featured product controls">
                  <button
                    type="button"
                    onClick={() => scrollToProduct(-1)}
                    aria-label="Show previous product"
                    className="featured-products-arrow"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToProduct(1)}
                    aria-label="Show next product"
                    className="featured-products-arrow"
                  >
                    <ArrowRight size={18} />
                  </button>
                </div>
              )}
              {categories.length > 0 && (
                <div className="featured-category-tabs" role="group" aria-label="Filter featured furniture by category">
                  <button
                    type="button"
                    aria-pressed={activeCategory === "all"}
                    onClick={() => selectCategory("all")}
                    className={`featured-category-tab${activeCategory === "all" ? " is-active" : ""}`}
                  >
                    <Grid2X2 size={17} />
                    All Furniture
                  </button>
                  {categories.map((category) => {
                    const CategoryIcon = getCategoryIcon(category);
                    return (
                      <button
                        key={category}
                        type="button"
                        aria-pressed={activeCategory === category}
                        onClick={() => selectCategory(category)}
                        className={`featured-category-tab${activeCategory === category ? " is-active" : ""}`}
                      >
                        <CategoryIcon size={18} />
                        {getCategoryLabel(category)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {loading ? (
          <div className="featured-products-loading">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="featured-product-skeleton">
                <div className="featured-product-skeleton-image animate-pulse" />
                <div className="space-y-3 p-4">
                  <div className="h-3 w-1/3 animate-pulse rounded bg-[#f1e9df]" />
                  <div className="h-5 w-3/4 animate-pulse rounded bg-[#f1e9df]" />
                  <div className="h-9 animate-pulse rounded bg-[#f1e9df]" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="featured-products-error">
            <p className="text-sm font-medium text-red-800">{error}</p>
            <button
              type="button"
              onClick={retryProducts}
              className="mt-4 rounded-lg bg-[#351d0e] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#ab440d]"
            >
              Try again
            </button>
          </div>
        ) : products.length ? (
          visibleProducts.length ? (
            <>
              <div className="featured-products-carousel">
                <div
                  key={activeCategory}
                  ref={sliderRef}
                  className="featured-products-track"
                  onScroll={syncSliderPages}
                  aria-label="Featured products"
                >
                  {visibleProducts.map((product, index) => (
                    <div key={product.id} className="featured-product-item">
                      <ProductCard product={product} featured imagePriority={index < 4} />
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="featured-products-empty-filter">
              No products are available in this category right now.
            </div>
          )
        ) : (
          <div className="featured-products-empty">
            <h3>Our collection is on its way</h3>
            <p>Check back soon to discover our latest furniture.</p>
          </div>
        )}
      </PageContainer>
    </section>
  );
};

export default FeaturedProducts;
