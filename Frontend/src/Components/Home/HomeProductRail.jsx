import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Armchair, ArrowLeft, ArrowRight, BedDouble, Leaf, Sofa, Tag, Utensils, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import PageContainer from "../CommenComponents/PageContainer";
import ProductCard from "../Shop/ProductCard";
import { fetchAllHomeProducts } from "./fetchAllHomeProducts";
import { getCachedRequest, peekCachedRequest } from "../../utils/requestCache";
import "./HomeProductRail.css";

const OFFER_CATEGORIES = [
  { key: "bedroom", label: "Bedroom", Icon: BedDouble, pattern: /bedroom|bed/i },
  { key: "living", label: "Living Room", Icon: Sofa, pattern: /living|home decor|sofa/i },
  { key: "dining", label: "Dining", Icon: Utensils, pattern: /dining/i },
  { key: "outdoor", label: "Outdoor", Icon: Leaf, pattern: /outdoor|garden/i },
  { key: "kitchen", label: "Kitchen", Icon: Utensils, pattern: /kitchen/i },
  { key: "office", label: "Office", Icon: Armchair, pattern: /office|study/i },
];

function matchesOfferCategory(product, pattern) {
  const category = `${product.category || ""} ${product.subcategory || ""}`;
  return pattern.test(category);
}

export default function HomeProductRail({
  id,
  eyebrow,
  title,
  accentTitle,
  description,
  emptyMessage,
  sortProducts,
  layout = "standard",
  autoSwipe = false,
}) {
  const cacheKey = `home:product-rail:${id}`;
  const cachedProducts = peekCachedRequest(cacheKey);
  const [products, setProducts] = useState(cachedProducts || []);
  const [loading, setLoading] = useState(!cachedProducts);
  const [error, setError] = useState("");
  const [activeOfferCategory, setActiveOfferCategory] = useState("all");
  const sliderRef = useRef(null);
  const isCarouselHovered = useRef(false);
  const isCarouselFocused = useRef(false);
  const isSplitLayout = layout === "split";
  const isOfferLayout = layout === "offers";

  const requestProducts = useCallback((force = false) => getCachedRequest(
    cacheKey,
    async () => {
      const products = await fetchAllHomeProducts(
        { status: "All", exclude_combo_products: true },
        { force },
      );
      const activeProducts = products.filter((product) =>
        product.status === "Active" && product.product_type !== "Combo Product",
      );
      return sortProducts(activeProducts);
    },
    { force },
  ), [cacheKey, sortProducts]);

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
          console.error(`${title} request failed:`, requestError);
          setError(requestError.response?.data?.message || requestError.message || "Could not load products.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [requestProducts, title]);

  const retryProducts = () => {
    setLoading(true);
    setError("");
    requestProducts(true)
      .then(setProducts)
      .catch((requestError) => {
        console.error(`${title} request failed:`, requestError);
        setError(requestError.response?.data?.message || requestError.message || "Could not load products.");
      })
      .finally(() => setLoading(false));
  };

  const scrollProducts = useCallback((direction) => {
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

  const offerCategories = useMemo(() => OFFER_CATEGORIES.filter(({ pattern }) =>
    products.some((product) => matchesOfferCategory(product, pattern)),
  ), [products]);
  const visibleProducts = useMemo(() => {
    if (!isOfferLayout || activeOfferCategory === "all") return products;
    const category = offerCategories.find((item) => item.key === activeOfferCategory);
    return category
      ? products.filter((product) => matchesOfferCategory(product, category.pattern))
      : products;
  }, [activeOfferCategory, isOfferLayout, offerCategories, products]);

  useEffect(() => {
    if (
      !autoSwipe ||
      loading ||
      error ||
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
      scrollProducts(1);
    }, 2500);

    return () => window.clearInterval(intervalId);
  }, [autoSwipe, error, loading, scrollProducts, visibleProducts.length]);

  const maximumDiscount = useMemo(() => Math.max(0, ...products.map((product) => {
    const mrp = Number(product.mrp) || 0;
    const price = Number(product.offer_price ?? product.selling_price ?? product.mrp) || 0;
    return mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  })), [products]);

  const selectOfferCategory = (category) => {
    setActiveOfferCategory(category);
    sliderRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  };

  const controls = (
    <div className="home-product-rail-controls">
      <button
        type="button"
        onClick={() => scrollProducts(-1)}
        aria-label={`Scroll to previous ${title.toLowerCase()}`}
        className="home-product-rail-arrow"
      >
        <ArrowLeft size={18} />
      </button>
      <button
        type="button"
        onClick={() => scrollProducts(1)}
        aria-label={`Scroll to more ${title.toLowerCase()}`}
        className="home-product-rail-arrow is-next"
      >
        <ArrowRight size={18} />
      </button>
    </div>
  );

  const productContent = loading ? (
    <div className={`home-product-rail-loading ${isSplitLayout ? "is-split" : ""} ${isOfferLayout ? "is-offers" : ""}`}>
      {Array.from({ length: isSplitLayout || isOfferLayout ? 5 : 4 }, (_, index) => (
        <div key={index} className="home-product-rail-skeleton">
          <div className="aspect-[4/3] animate-pulse bg-[#f1e9df]" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-1/3 animate-pulse rounded bg-[#f1e9df]" />
            <div className="h-5 w-3/4 animate-pulse rounded bg-[#f1e9df]" />
            <div className="h-9 animate-pulse rounded bg-[#f1e9df]" />
          </div>
        </div>
      ))}
    </div>
  ) : error ? (
    <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-8 text-center">
      <p className="text-sm font-medium text-red-800">{error}</p>
      <button
        type="button"
        onClick={retryProducts}
        className="mt-4 rounded-lg bg-[#351d0e] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#ab440d]"
      >
        Try again
      </button>
    </div>
  ) : (isOfferLayout ? visibleProducts.length > 0 : products.length > 0) ? (
    <div
      ref={sliderRef}
      className={`home-product-rail-track flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-3 ${isSplitLayout ? "is-split" : ""} ${isOfferLayout ? "is-offers" : ""}`}
      aria-label={title}
    >
      {visibleProducts.map((product, index) => (
        <div key={product.id} className="home-product-rail-item w-[min(82vw,300px)] shrink-0 snap-start sm:w-[min(44vw,300px)] lg:w-[calc((100%-3.75rem)/4)] xl:w-[calc((100%-5rem)/5)]">
          <ProductCard
            product={product}
            featured={isSplitLayout || isOfferLayout}
            inlineDiscount={isSplitLayout}
            offerPresentation={isOfferLayout}
            imagePriority={index === 0}
          />
        </div>
      ))}
    </div>
  ) : (
    isOfferLayout && products.length > 0 ? (
      <div className="rounded-2xl border border-dashed border-[#d9c4aa] bg-white px-5 py-12 text-center">
        <h3 className="text-lg font-semibold text-[#351d0e]">No offers in this category</h3>
        <button type="button" onClick={() => selectOfferCategory("all")} className="mt-3 text-sm font-bold text-[#ab440d] hover:underline">
          Show all offers
        </button>
      </div>
    ) : (
      <div className="rounded-2xl border border-dashed border-[#d9c4aa] bg-white px-5 py-12 text-center">
        <h3 className="text-lg font-semibold text-[#351d0e]">No {title.toLowerCase()} available right now</h3>
        <p className="mt-2 text-sm text-[#8b735e]">{emptyMessage}</p>
      </div>
    )
  );

  return (
    <section
      id={id}
      className={`home-product-rail py-12 sm:py-14${isSplitLayout ? " home-product-rail--split" : ""}${isOfferLayout ? " home-product-rail--offers" : ""}`}
      onPointerEnter={() => { isCarouselHovered.current = true; }}
      onPointerLeave={() => { isCarouselHovered.current = false; }}
      onFocusCapture={() => { isCarouselFocused.current = true; }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          isCarouselFocused.current = false;
        }
      }}
    >
      <PageContainer>
        {isSplitLayout ? (
          <div className="home-product-rail-layout">
            <div className="home-product-rail-intro">
              <p className="home-product-rail-eyebrow">
                {eyebrow}
                <span aria-hidden="true" />
              </p>
              <h2 className="home-product-rail-title">
                {title}
                {accentTitle && <>{" "}<span>{accentTitle}</span></>}
              </h2>
              <p className="home-product-rail-description">{description}</p>
              <Link to="/shop" className="home-product-rail-view-all">
                View All Products
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
            <div className="home-product-rail-main">
              {controls}
              {productContent}
            </div>
          </div>
        ) : isOfferLayout ? (
          <div className="home-offers-layout">
            <div className="home-offers-heading">
              <div>
                <p className="home-offers-eyebrow">
                  <Zap size={17} fill="currentColor" aria-hidden="true" />
                  Furniture deals
                  <span aria-hidden="true" />
                </p>
                <h2 className="home-offers-title">
                  Best <span>Offers</span>
                </h2>
                <p className="home-offers-description">{description}</p>
              </div>
              <div className="home-offers-heading-actions">
                <div className="home-offers-savings">
                  <Tag size={18} aria-hidden="true" />
                  <span>{maximumDiscount > 0 ? `Save up to ${maximumDiscount}%` : "Shop exclusive offers"}</span>
                </div>
                {controls}
              </div>
            </div>
            <div className="home-offers-categories" role="group" aria-label="Filter offers by room">
              <button
                type="button"
                aria-pressed={activeOfferCategory === "all"}
                onClick={() => selectOfferCategory("all")}
                className={`home-offers-category${activeOfferCategory === "all" ? " is-active" : ""}`}
              >
                <Tag size={17} aria-hidden="true" />
                All Offers
              </button>
              {offerCategories.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={activeOfferCategory === key}
                  onClick={() => selectOfferCategory(key)}
                  className={`home-offers-category${activeOfferCategory === key ? " is-active" : ""}`}
                >
                  <Icon size={18} aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
            {productContent}
          </div>
        ) : (
          <>
            <div className="mb-7 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ab440d]">{eyebrow}</p>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#351d0e] sm:text-4xl">{title}</h2>
                <p className="mt-2 text-sm text-[#8b735e] sm:text-base">{description}</p>
              </div>
              <div className="hidden shrink-0 items-center gap-2 sm:flex">
                {controls}
              </div>
            </div>
            {productContent}
          </>
        )}
      </PageContainer>
    </section>
  );
}
