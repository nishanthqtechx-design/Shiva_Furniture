import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Grid2X2,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../../api";
import { createRequestCacheKey, getCachedRequest, peekCachedRequest } from "../../utils/requestCache";
import PageContainer from "../CommenComponents/PageContainer";
import ProductCard, { ProductListCard } from "./ProductCard";
import { categoryIsVisible } from "../../utils/categories";
import "./Shop.css";

const MAX_PRICE = 600000;
const EMPTY_PRODUCTS = [];
const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "price-low", label: "Price: Low to High" },
  { value: "price-high", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
];
const MATERIALS = ["Solid Wood", "Engineered Wood", "Upholstered", "Plywood", "Metal"];
const OFFER_THRESHOLDS = [5, 10, 20, 30, 40, 50, 60, 75];

function FilterSection({ title, children }) {
  const [isOpen, setIsOpen] = useState(true);
  const contentId = useId();

  return (
    <section className="shop-filter-group border-b border-[#f0e2d3] py-3 last:border-0">
      <h3 className="shop-filter-group-title text-[12px] font-bold text-[#302218]">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={contentId}
          onClick={() => setIsOpen((open) => !open)}
          className="shop-filter-group-toggle flex w-full items-center justify-between rounded-lg text-left transition hover:text-[#ab440d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ab440d]"
        >
          {title}
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#fff2e3] text-[#ab440d]">
            <ChevronDown size={14} className={`transition-transform duration-200 ${isOpen ? "" : "-rotate-90"}`} />
          </span>
        </button>
      </h3>
      <div id={contentId} hidden={!isOpen} className="shop-filter-group-content pt-2">
        {children}
      </div>
    </section>
  );
}

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchTerm = searchParams.get("search")
    || searchParams.get("room")?.replace(/-/g, " ")
    || "";
  const category = searchParams.get("category") || "";
  const material = searchParams.get("material") || "";
  const availability = searchParams.get("availability") || "";
  const minRating = searchParams.get("minRating") || "";
  const minOffer = searchParams.get("minOffer") || "";
  const maxPriceParam = searchParams.get("maxPrice");
  const requestedMaxPrice = maxPriceParam === null ? Number.NaN : Number(maxPriceParam);
  const maxPrice = Number.isFinite(requestedMaxPrice) && requestedMaxPrice >= 0
    ? requestedMaxPrice
    : null;
  const sort = searchParams.get("sort") || "featured";
  const requestedPage = Number(searchParams.get("page"));
  const currentPage = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const [filterOpen, setFilterOpen] = useState(
    () => window.matchMedia("(min-width: 1024px)").matches,
  );
  const productsPerPage = filterOpen ? 12 : 15;
  const productParams = useMemo(() => {
    const params = {
      page: currentPage,
      limit: productsPerPage,
      search: searchTerm,
      status: "All",
      sort,
    };
    if (category) params.category = category;
    if (material) params.material = material;
    if (availability) params.availability = availability;
    if (minRating) params.minRating = minRating;
    if (minOffer) params.minOffer = minOffer;
    if (maxPrice !== null) params.maxPrice = maxPrice;
    return params;
  }, [availability, category, currentPage, maxPrice, material, minOffer, minRating, productsPerPage, searchTerm, sort]);
  const productCacheKey = createRequestCacheKey("/products", productParams);
  const cachedProductsResponse = peekCachedRequest(productCacheKey);
  const categoriesCacheKey = createRequestCacheKey("/categories");
  const cachedCategoryData = peekCachedRequest(categoriesCacheKey);
  const cachedCategories = Array.isArray(cachedCategoryData)
    ? cachedCategoryData.filter(categoryIsVisible)
    : undefined;
  const [productLoadState, setProductLoadState] = useState({
    key: productCacheKey,
    data: cachedProductsResponse,
    error: "",
  });
  const productResponse = peekCachedRequest(productCacheKey) ||
    (productLoadState.key === productCacheKey ? productLoadState.data : undefined);
  const products = productResponse?.products || EMPTY_PRODUCTS;
  const pagination = productResponse?.pagination || { total: 0, totalPages: 1 };
  const availableMinPrice = Number(productResponse?.priceRange?.min ?? 0);
  const availableMaxPrice = Number(productResponse?.priceRange?.max ?? MAX_PRICE);
  const error = productLoadState.key === productCacheKey ? productLoadState.error : "";
  const [categories, setCategories] = useState(cachedCategories || []);
  const [categoryError, setCategoryError] = useState("");
  const loading = !productResponse && !error;
  const [reloadKey, setReloadKey] = useState(0);
  const [listView, setListView] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [priceEdit, setPriceEdit] = useState(null);
  const sortDropdownRef = useRef(null);
  const sortMenuRef = useRef(null);
  const sortButtonRef = useRef(null);
  const priceDraft = priceEdit?.query === searchParams.toString()
    ? priceEdit.value
    : maxPrice ?? availableMaxPrice;
  const selectedSortLabel = SORT_OPTIONS.find((option) => option.value === sort)?.label || "Featured";

  useEffect(() => {
    const desktopBreakpoint = window.matchMedia("(min-width: 1024px)");
    const syncFiltersWithBreakpoint = (event) => {
      setFilterOpen(event.matches);
    };

    desktopBreakpoint.addEventListener("change", syncFiltersWithBreakpoint);
    return () => desktopBreakpoint.removeEventListener("change", syncFiltersWithBreakpoint);
  }, []);

  useEffect(() => {
    if (!filterOpen || window.matchMedia("(min-width: 1024px)").matches) return undefined;

    const originalOverflow = document.body.style.overflow;
    const closeFiltersOnEscape = (event) => {
      if (event.key === "Escape") setFilterOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeFiltersOnEscape);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", closeFiltersOnEscape);
    };
  }, [filterOpen]);

  useEffect(() => {
    if (!sortOpen) return undefined;

    sortMenuRef.current?.querySelector("button")?.focus();
    const handlePointerDown = (event) => {
      if (!sortDropdownRef.current?.contains(event.target)) setSortOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSortOpen(false);
        sortButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [sortOpen]);

  useEffect(() => {
    let active = true;
    getCachedRequest(categoriesCacheKey, async () => {
      const { data } = await api.get("/categories");
      if (!Array.isArray(data)) throw new Error("The categories response did not contain a category list.");
      return data;
    })
      .then((data) => {
        if (!Array.isArray(data)) throw new Error("The categories response did not contain a category list.");
        if (active) {
          setCategories(data.filter(categoryIsVisible));
          setCategoryError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          console.error("Shop categories request failed:", requestError);
          setCategoryError("Categories could not be loaded.");
        }
      });
    return () => {
      active = false;
    };
  }, [categoriesCacheKey]);

  useEffect(() => {
    let active = true;
    getCachedRequest(productCacheKey, async () => {
      const { data } = await api.get("/products", { params: productParams });
      if (!Array.isArray(data?.products)) {
        throw new Error("The products response did not contain a product list.");
      }
      return data;
    })
      .then((data) => {
        if (!Array.isArray(data?.products)) {
          throw new Error("The products response did not contain a product list.");
        }
        if (active) {
        setProductLoadState({ key: productCacheKey, data, error: "" });
        }
      })
      .catch((requestError) => {
        if (active) {
          console.error("Shop products request failed:", requestError);
        setProductLoadState({
          key: productCacheKey,
          error: requestError.response?.data?.message || requestError.message || "Could not load products.",
        });
        }
      });

    return () => {
      active = false;
    };
  }, [availability, category, currentPage, maxPrice, material, minOffer, minRating, productsPerPage, reloadKey, searchTerm, sort]);

  const updateParams = (updates, resetPage = true) => {
    const nextParams = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value) nextParams.set(key, String(value));
      else nextParams.delete(key);
    });
    if (resetPage) nextParams.delete("page");
    setSearchParams(nextParams);
  };

  const toggleFilters = () => {
    setFilterOpen((open) => !open);
    updateParams({});
  };

  const updateSearchParams = (nextSearch) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("room");
    nextParams.delete("page");
    if (nextSearch) nextParams.set("search", nextSearch);
    else nextParams.delete("search");
    setSearchParams(nextParams);
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const nextSearch = searchTerm.trim();
    updateSearchParams(nextSearch);
  };

  const handleSearchChange = (event) => {
    updateSearchParams(event.target.value);
  };

  const goToPage = (page) => {
    updateParams({ page: page === 1 ? "" : page }, false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clearFilters = () => updateParams({
    category: "",
    material: "",
    availability: "",
    minRating: "",
    minOffer: "",
    maxPrice: "",
    sort: "",
  });

  const clearAll = () => {
    const nextParams = new URLSearchParams();
    if (searchTerm) nextParams.set("search", searchTerm);
    setSearchParams(nextParams);
  };

  const retryProducts = () => {
    setProductLoadState({ key: productCacheKey, error: "" });
    setReloadKey((key) => key + 1);
  };

  const filterChips = [
    category && { label: category, key: "category" },
    material && { label: material, key: "material" },
    availability && { label: availability === "in-stock" ? "In stock" : "Out of stock", key: "availability" },
    minRating && { label: `${minRating} stars & up`, key: "minRating" },
    minOffer && { label: `${minOffer}% off & above`, key: "minOffer" },
    maxPrice !== null && { label: `Up to ₹${maxPrice.toLocaleString("en-IN")}`, key: "maxPrice" },
  ].filter(Boolean);

  const pageStart = pagination.total ? (currentPage - 1) * productsPerPage + 1 : 0;
  const pageEnd = Math.min(currentPage * productsPerPage, pagination.total);
  const productGridClass = listView
    ? filterOpen
      ? "grid-cols-1 sm:grid-cols-2"
      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
    : filterOpen
      ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"
      : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5";

  return (
    <main className="shop-page min-h-[60vh] pb-12 text-[#302218]">
      <section
        className="shop-page-hero"
        aria-labelledby="shop-page-title"
      >
        <div
          aria-hidden="true"
          className="shop-page-hero-photo"
          style={{ backgroundImage: 'url("/images/pageheader.webp")' }}
        />
        <PageContainer className="shop-page-hero-content">
          <nav aria-label="Breadcrumb" className="shop-breadcrumbs">
            <Link to="/">Home</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">Shop</span>
          </nav>
          <h1 id="shop-page-title">Shop Our Furniture</h1>
          <p>Discover premium and stylish furniture for your home and office.</p>
        </PageContainer>
      </section>

      <PageContainer className="shop-page-container">

        <div className={`shop-products-layout grid gap-5 ${filterOpen ? "lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)]" : "grid-cols-1"}`}>
          {filterOpen && (
            <button
              type="button"
              className="shop-filter-backdrop"
              onClick={() => setFilterOpen(false)}
              aria-label="Close filters"
            />
          )}
          {filterOpen && <aside id="shop-filter-sidebar" aria-label="Product filters" className="shop-filter-panel h-fit rounded-2xl border border-[#ead8c7] bg-white px-4 shadow-[0_8px_24px_rgba(53,29,14,0.07)] lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
            <div className="shop-filter-panel-header -mx-4 mb-1 flex items-center justify-between gap-2 rounded-t-2xl border-b border-[#f1e2d1] bg-gradient-to-r from-[#fff0df] via-[#fff8ef] to-white px-4 py-3.5">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#302218]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ab440d] text-white shadow-sm">
                    <SlidersHorizontal size={16} />
                  </span>
                  Filters
                  {filterChips.length > 0 && (
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#ab440d] shadow-sm">
                      {filterChips.length}
                    </span>
                  )}
                </h2>
                <p className="ml-10 mt-0.5 text-[10px] text-[#8b735e]">Refine your furniture search</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#f0c99f] bg-white px-2.5 py-1.5 text-[10px] font-bold text-[#ab440d] shadow-sm transition hover:border-[#ab440d] hover:bg-[#fff3e5]"
                >
                  <RotateCcw size={11} /> Clear
                </button>
                <button
                  type="button"
                  onClick={() => setFilterOpen(false)}
                  aria-label="Close filters"
                  className="shop-filter-close"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            <FilterSection title="Category">
              {categoryError ? (
                <p role="status" className="text-xs text-[#ab440d]">{categoryError}</p>
              ) : (
                <div className="max-h-44 space-y-0.5 overflow-y-auto">
                  {categories.map((item) => (
                    <label key={item.id || item.catId || item.name} className="group flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] text-[#47382b] transition hover:bg-[#fff7ed]">
                      <input
                        type="checkbox"
                        checked={category === item.name}
                        onChange={() => updateParams({ category: category === item.name ? "" : item.name })}
                        className="h-4 w-4 cursor-pointer rounded border-[#d9c6b3] accent-[#ab440d]"
                      />
                      <span className="flex-1 font-medium group-hover:text-[#ab440d]">{item.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </FilterSection>

            <FilterSection title="Price range">
              <div className="mb-2 flex justify-between text-[10px] font-semibold text-[#594b3d]">
                <span className="rounded-md bg-[#f7f1e9] px-2 py-1">₹{availableMinPrice.toLocaleString("en-IN")}</span>
                <span className="rounded-md bg-[#fff0df] px-2 py-1 text-[#ab440d]">
                  {priceDraft >= availableMaxPrice
                    ? `₹${availableMaxPrice.toLocaleString("en-IN")}+`
                    : `₹${priceDraft.toLocaleString("en-IN")}`}
                </span>
              </div>
              <div className="rounded-xl border border-[#f1e4d6] bg-[#fffcf8] px-2.5 py-2">
                <input
                  type="range"
                  min={availableMinPrice}
                  max={Math.max(availableMinPrice, availableMaxPrice)}
                  step="5000"
                  value={Math.min(availableMaxPrice, Math.max(availableMinPrice, priceDraft))}
                  aria-label="Maximum price"
                  disabled={!pagination.total || availableMaxPrice <= availableMinPrice}
                  onChange={(event) => setPriceEdit({
                    query: searchParams.toString(),
                    value: Number(event.target.value),
                  })}
                  onPointerUp={() => updateParams({ maxPrice: priceDraft >= availableMaxPrice ? "" : priceDraft })}
                  onKeyUp={() => updateParams({ maxPrice: priceDraft >= availableMaxPrice ? "" : priceDraft })}
                  className="h-2 w-full cursor-pointer accent-[#ab440d]"
                />
              </div>
            </FilterSection>

            <FilterSection title="Material">
              <div className="space-y-0.5">
                {MATERIALS.map((item) => (
                  <label key={item} className="group flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] text-[#47382b] transition hover:bg-[#fff7ed]">
                    <input
                      type="checkbox"
                      checked={material === item}
                      onChange={() => updateParams({ material: material === item ? "" : item })}
                      className="h-4 w-4 cursor-pointer rounded border-[#d9c6b3] accent-[#ab440d]"
                    />
                    <span className="font-medium group-hover:text-[#ab440d]">{item}</span>
                  </label>
                ))}
              </div>
            </FilterSection>

            <FilterSection title="Customer rating">
              <div className="space-y-0.5">
                {[4, 3, 2, 1].map((rating) => (
                  <label key={rating} className="group flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[10px] text-[#47382b] transition hover:bg-[#fff7ed]">
                    <input
                      type="checkbox"
                      checked={minRating === String(rating)}
                      onChange={() => updateParams({ minRating: minRating === String(rating) ? "" : rating })}
                      className="h-4 w-4 cursor-pointer rounded border-[#d9c6b3] accent-[#ab440d]"
                    />
                    <span className="inline-flex text-[#f1d2bf]">
                      {Array.from({ length: 5 }, (_, index) => (
                        <Star key={index} size={12} className={index < rating ? "fill-current" : "text-[#d7cabe]"} />
                      ))}
                    </span>
                    <span>&amp; above</span>
                  </label>
                ))}
              </div>
            </FilterSection>

            <FilterSection title="Availability">
              <div className="space-y-0.5 pb-1">
                {[["in-stock", "In stock"], ["out-of-stock", "Out of stock"]].map(([value, label]) => (
                  <label key={value} className="group flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] text-[#47382b] transition hover:bg-[#fff7ed]">
                    <input
                      type="checkbox"
                      checked={availability === value}
                      onChange={() => updateParams({ availability: availability === value ? "" : value })}
                      className="h-4 w-4 cursor-pointer rounded border-[#d9c6b3] accent-[#ab440d]"
                    />
                    <span className="font-medium group-hover:text-[#ab440d]">{label}</span>
                  </label>
                ))}
              </div>
            </FilterSection>

            <FilterSection title="Offers">
              <div className="space-y-0.5">
                <label className="group flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] text-[#47382b] transition hover:bg-[#fff7ed]">
                  <input
                    type="radio"
                    name="minimum-offer"
                    checked={!minOffer}
                    onChange={() => updateParams({ minOffer: "" })}
                    className="h-4 w-4 cursor-pointer accent-[#ab440d]"
                  />
                  <span className="font-medium group-hover:text-[#ab440d]">Any offer</span>
                </label>
                {OFFER_THRESHOLDS.map((threshold) => (
                  <label key={threshold} className="group flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] text-[#47382b] transition hover:bg-[#fff7ed]">
                    <input
                      type="radio"
                      name="minimum-offer"
                      checked={minOffer === String(threshold)}
                      onChange={() => updateParams({ minOffer: threshold })}
                      className="h-4 w-4 cursor-pointer accent-[#ab440d]"
                    />
                    <span className="font-medium group-hover:text-[#ab440d]">{threshold}% off &amp; above</span>
                  </label>
                ))}
              </div>
            </FilterSection>
          </aside>}

          <section
            aria-label="Furniture products"
            className="shop-product-results min-w-0"
          >
            <div className="shop-results-toolbar">
              <p className="shop-results-count">
                Showing {pageStart}–{pageEnd} of {pagination.total} products
                {searchTerm && <span>for “{searchTerm}”</span>}
              </p>
              <form onSubmit={handleSearch} className="shop-search-form flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#dccfc1] bg-white p-1.5 shadow-sm sm:max-w-[560px]">
                <Search size={18} className="ml-2 shrink-0 text-[#4c392a]" />
                <input
                  type="search"
                  name="search"
                  value={searchTerm}
                  onChange={handleSearchChange}
                  placeholder="Search furniture, e.g., sofa, bed, dining..."
                  aria-label="Search furniture"
                  className="min-w-0 flex-1 bg-transparent px-1 py-2 text-xs text-[#351d0e] outline-none placeholder:text-[#998b7e] sm:text-sm"
                />
                <button type="submit" className="rounded-md bg-[#ab440d] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#ab440d] sm:px-6 sm:text-sm">
                  Search
                </button>
              </form>
              <div className="shop-toolbar-controls">
                <div className="shop-sort-view-controls">
                <span id="sort-by-label" className="whitespace-nowrap text-xs font-semibold text-[#ab440d]">Sort by:</span>
                <div ref={sortDropdownRef} className="relative">
                  <button
                    ref={sortButtonRef}
                    type="button"
                    id="shop-sort"
                    aria-labelledby="sort-by-label shop-sort-value"
                    aria-haspopup="menu"
                    aria-expanded={sortOpen}
                    aria-controls="shop-sort-menu"
                    onClick={() => setSortOpen((open) => !open)}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowDown" && !sortOpen) {
                        event.preventDefault();
                        setSortOpen(true);
                      }
                    }}
                    className={`inline-flex h-9 min-w-[132px] items-center justify-between gap-3 rounded-lg border bg-[#fff8ef] px-3 text-xs font-semibold text-[#ab440d] outline-none transition focus-visible:ring-2 focus-visible:ring-[#ab440d]/30 ${sortOpen ? "border-[#ab440d] shadow-[0_0_0_2px_rgba(171, 68, 13,0.12)]" : "border-[#ab440d]/60 hover:border-[#ab440d]"}`}
                  >
                    <span id="shop-sort-value">{selectedSortLabel}</span>
                    <ChevronDown size={14} aria-hidden="true" className={`shrink-0 text-[#ab440d] transition-transform ${sortOpen ? "rotate-180" : ""}`} />
                  </button>
                  {sortOpen && (
                    <div
                      ref={sortMenuRef}
                      id="shop-sort-menu"
                      role="menu"
                      aria-labelledby="sort-by-label"
                      onKeyDown={(event) => {
                        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
                        event.preventDefault();
                        const menuItems = Array.from(sortMenuRef.current?.querySelectorAll('[role="menuitemradio"]') || []);
                        const currentIndex = menuItems.indexOf(document.activeElement);
                        const nextIndex = event.key === "Home"
                          ? 0
                          : event.key === "End"
                            ? menuItems.length - 1
                            : (currentIndex + (event.key === "ArrowDown" ? 1 : -1) + menuItems.length) % menuItems.length;
                        menuItems[nextIndex]?.focus();
                      }}
                      className="absolute right-0 z-30 mt-2 w-52 origin-top-right overflow-hidden rounded-xl border border-[#efc18d] bg-white p-1.5 shadow-[0_12px_30px_rgba(53,29,14,0.16)]"
                    >
                      {SORT_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          role="menuitemradio"
                          aria-checked={sort === option.value}
                          onClick={() => {
                            updateParams({ sort: option.value === "featured" ? "" : option.value });
                            setSortOpen(false);
                            sortButtonRef.current?.focus();
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs font-medium transition ${sort === option.value ? "bg-[#fff0df] font-bold text-[#ab440d]" : "text-[#554333] hover:bg-[#fff7ed] hover:text-[#ab440d]"}`}
                        >
                          {option.label}
                          {sort === option.value && <Check size={14} aria-hidden="true" className="text-[#ab440d]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setListView(false)}
                  aria-label="Grid view"
                  aria-pressed={!listView}
                  className={`hidden h-9 w-9 items-center justify-center rounded-md sm:flex ${!listView ? "bg-[#ab440d] text-white" : "border border-[#ded2c6] bg-white text-[#4d3b2b]"}`}
                >
                  <Grid2X2 size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => setListView(true)}
                  aria-label="List view"
                  aria-pressed={listView}
                  className={`hidden h-9 w-9 items-center justify-center rounded-md sm:flex ${listView ? "bg-[#ab440d] text-white" : "border border-[#ded2c6] bg-white text-[#4d3b2b]"}`}
                >
                  <List size={17} />
                </button>
                </div>
                <button
                  type="button"
                  onClick={toggleFilters}
                  aria-expanded={filterOpen}
                  aria-controls={filterOpen ? "shop-filter-sidebar" : undefined}
                  aria-label={filterOpen ? "Hide filters" : "Show filters"}
                  className={`shop-filter-toggle inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition ${filterOpen ? "bg-[#ab440d] text-white" : "border border-[#efc18d] bg-[#fff8ef] text-[#ab440d] hover:border-[#ab440d] hover:bg-[#fff0df]"}`}
                >
                  <SlidersHorizontal size={15} />
                  {filterOpen ? "Hide filters" : "Filters"}
                </button>
              </div>
            </div>

            {(filterChips.length > 0 || searchTerm) && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {filterChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => updateParams({ [chip.key]: "" })}
                    className="rounded-full border border-[#efdfce] bg-[#fffaf4] px-3 py-1 text-[11px] text-[#513c2c] hover:border-[#ab440d]"
                  >
                    {chip.label} <span className="ml-1 text-[#8c7460]">×</span>
                  </button>
                ))}
                {filterChips.length > 0 && <button type="button" onClick={clearFilters} className="text-xs font-semibold text-[#ab440d]">Clear all</button>}
              </div>
            )}

            {loading ? (
              listView ? (
                <div className={`shop-product-grid ${listView ? "shop-product-grid-list" : ""} mt-4 grid gap-3 ${productGridClass}`}>
                  {Array.from({ length: productsPerPage }, (_, index) => (
                    <div key={index} className="flex h-[112px] overflow-hidden rounded-xl border border-[#eee4d8] bg-white">
                      <div className="w-[38%] animate-pulse bg-[#f1e9df]" />
                      <div className="flex-1 space-y-2 p-3">
                        <div className="h-3 w-1/3 animate-pulse rounded bg-[#f1e9df]" />
                        <div className="h-4 w-3/4 animate-pulse rounded bg-[#f1e9df]" />
                        <div className="h-3 w-1/2 animate-pulse rounded bg-[#f1e9df]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`shop-product-grid ${listView ? "shop-product-grid-list" : ""} mt-4 grid gap-3 ${productGridClass}`}>
                  {Array.from({ length: productsPerPage }, (_, index) => (
                    <div key={index} className="overflow-hidden rounded-xl border border-[#eee4d8] bg-white">
                      <div className="aspect-[4/3] animate-pulse bg-[#f1e9df]" />
                      <div className="space-y-2 p-3">
                        <div className="h-3 w-1/3 animate-pulse rounded bg-[#f1e9df]" />
                        <div className="h-4 w-3/4 animate-pulse rounded bg-[#f1e9df]" />
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : error ? (
              <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-5 py-10 text-center">
                <p className="text-sm font-medium text-red-800">{error}</p>
                <button type="button" onClick={retryProducts} className="mt-4 rounded-lg bg-[#351d0e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ab440d]">
                  Try again
                </button>
              </div>
            ) : products.length ? (
              <>
                <div className={`shop-product-grid ${listView ? "shop-product-grid-list" : ""} mt-4 grid gap-3 ${productGridClass}`}>
                  {products.map((product, index) => listView
                    ? <ProductListCard key={product.id} product={product} imagePriority={index < 4} />
                    : <ProductCard key={product.id} product={product} compact catalog imagePriority={index < 4} />)}
                </div>

                {pagination.totalPages > 1 && (
                  <nav
                    className="mt-8 flex flex-col items-center gap-3 rounded-2xl border border-[#f0dfce] bg-gradient-to-r from-white via-[#fffaf4] to-white px-3 py-3 shadow-[0_6px_20px_rgba(53,29,14,0.05)] sm:flex-row sm:justify-between sm:px-4"
                    aria-label="Product pages"
                  >
                    <p className="text-xs text-[#806d5d]">
                      Page <span className="font-bold text-[#ab440d]">{currentPage}</span> of {pagination.totalPages}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => goToPage(currentPage - 1)}
                        disabled={currentPage <= 1}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#edd7c0] bg-white px-3 text-xs font-semibold text-[#695340] transition hover:border-[#ab440d] hover:bg-[#fff3e5] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronLeft size={14} /> Previous
                      </button>
                      {Array.from({ length: pagination.totalPages }, (_, index) => index + 1)
                        .filter((page) => page === 1 || page === pagination.totalPages || Math.abs(page - currentPage) <= 1)
                        .map((page, index, visiblePages) => (
                          <span key={page} className="contents">
                            {index > 0 && page - visiblePages[index - 1] > 1 && <span className="px-1 text-sm font-semibold text-[#b19a84]">…</span>}
                            <button
                              type="button"
                              onClick={() => goToPage(page)}
                              aria-current={page === currentPage ? "page" : undefined}
                              className={`h-9 min-w-9 rounded-lg border px-2 text-xs font-bold transition ${page === currentPage ? "border-[#ab440d] bg-gradient-to-b from-[#ab440d] to-[#ab440d] text-white shadow-[0_3px_8px_rgba(171, 68, 13,0.28)]" : "border-[#edd7c0] bg-white text-[#4b3929] hover:border-[#ab440d] hover:bg-[#fff3e5]"}`}
                            >
                              {page}
                            </button>
                          </span>
                        ))}
                      <button
                        type="button"
                        onClick={() => goToPage(currentPage + 1)}
                        disabled={currentPage >= pagination.totalPages}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#edd7c0] bg-white px-3 text-xs font-semibold text-[#695340] transition hover:border-[#ab440d] hover:bg-[#fff3e5] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Next <ChevronRight size={14} />
                      </button>
                    </div>
                  </nav>
                )}
              </>
            ) : (
              <div className="mt-5 rounded-xl border border-dashed border-[#d9c4aa] bg-white px-5 py-14 text-center">
                <h2 className="text-lg font-semibold text-[#351d0e]">No products found</h2>
                <p className="mt-2 text-sm text-[#8b735e]">Try changing your search or filters.</p>
                <button type="button" onClick={clearAll} className="mt-4 text-sm font-bold text-[#ab440d] hover:underline">Clear filters</button>
              </div>
            )}
          </section>
        </div>
      </PageContainer>
    </main>
  );
};

export default Shop;
