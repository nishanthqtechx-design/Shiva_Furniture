import { useCallback, useEffect, useRef, useState } from "react";
import { Armchair, ArrowRight, ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";
import { resolveMediaUrl } from "../../utils/media";
import { categoryIsVisible } from "../../utils/categories";
import { createRequestCacheKey, getCachedRequest, peekCachedRequest } from "../../utils/requestCache";
import { readPublicContentCache, writePublicContentCache } from "../../utils/publicContentCache";
import "./HomeCategories.css";

function getCategoryImage(images) {
  if (Array.isArray(images)) return resolveMediaUrl(images[0]);
  if (typeof images !== "string" || !images) return "";

  try {
    const parsedImages = JSON.parse(images);
    return resolveMediaUrl(Array.isArray(parsedImages) ? parsedImages[0] : "");
  } catch {
    return resolveMediaUrl(images);
  }
}

function getUniqueCategories(categories) {
  const uniqueCategories = [];
  const categoryIndexes = new Map();

  for (const category of categories) {
    const identity = String(category.catId || category.cat_id || category.name || "")
      .trim()
      .toLowerCase();
    if (!identity) {
      uniqueCategories.push(category);
      continue;
    }

    const existingIndex = categoryIndexes.get(identity);
    if (existingIndex === undefined) {
      categoryIndexes.set(identity, uniqueCategories.length);
      uniqueCategories.push(category);
    } else if (
      !getCategoryImage(uniqueCategories[existingIndex].images) &&
      getCategoryImage(category.images)
    ) {
      uniqueCategories[existingIndex] = category;
    }
  }

  return uniqueCategories;
}

const HomeCategories = () => {
  const categoriesCacheKey = createRequestCacheKey("/categories");
  const cachedCategoryData = peekCachedRequest(categoriesCacheKey);
  const [storedCategoryData] = useState(() => readPublicContentCache("categories", Array.isArray));
  const initialCategoryData = cachedCategoryData ?? storedCategoryData;
  const cachedCategories = Array.isArray(initialCategoryData)
    ? getUniqueCategories(initialCategoryData.filter(categoryIsVisible))
    : undefined;
  const hasInitialCategories = useRef(cachedCategories !== undefined);
  const [categories, setCategories] = useState(cachedCategories || []);
  const [loading, setLoading] = useState(cachedCategories === undefined);
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);
  const sliderRef = useRef(null);
  const isSliderHovered = useRef(false);

  const requestCategories = useCallback(async (force = false) => {
    const data = await getCachedRequest(
      categoriesCacheKey,
      async () => {
        const { data } = await api.get("/categories");
        if (!Array.isArray(data)) {
          throw new Error("The categories response did not contain a category list.");
        }
        writePublicContentCache("categories", data);
        return data;
      },
      { force },
    );
    return getUniqueCategories(data.filter(categoryIsVisible));
  }, [categoriesCacheKey]);

  useEffect(() => {
    let active = true;
    requestCategories()
      .then((items) => {
        if (active) {
          setCategories(items);
          setError("");
          hasInitialCategories.current = true;
        }
      })
      .catch((requestError) => {
        if (active) {
          console.error("Home categories request failed:", requestError);
          if (!hasInitialCategories.current) {
            setError(requestError.response?.data?.message || requestError.message || "Could not load categories.");
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [requestCategories]);

  useEffect(() => {
    const slider = sliderRef.current;
    if (showAll || !slider || loading || error || categories.length < 2) return undefined;

    const intervalId = window.setInterval(() => {
      if (isSliderHovered.current) return;

      const maxScroll = slider.scrollWidth - slider.clientWidth;
      if (maxScroll <= 0) return;

      if (slider.scrollLeft >= maxScroll - 2) {
        slider.style.scrollBehavior = "auto";
        slider.scrollLeft = 0;
        slider.style.scrollBehavior = "";
        return;
      }

      const firstCategory = slider.firstElementChild;
      if (!firstCategory) return;
      const gap = Number.parseFloat(window.getComputedStyle(slider).columnGap) || 0;
      slider.scrollBy({
        left: firstCategory.getBoundingClientRect().width + gap,
        behavior: "smooth",
      });
    }, 3500);

    return () => window.clearInterval(intervalId);
  }, [categories.length, error, loading, showAll]);

  const retryCategories = () => {
    setLoading(true);
    setError("");
    requestCategories(true)
      .then((items) => {
        setCategories(items);
        hasInitialCategories.current = true;
      })
      .catch((requestError) => {
        console.error("Home categories request failed:", requestError);
        if (!hasInitialCategories.current) {
          setError(requestError.response?.data?.message || requestError.message || "Could not load categories.");
        }
      })
      .finally(() => setLoading(false));
  };

  return (
    <section className="home-categories-section relative overflow-hidden">
      <div className="pointer-events-none absolute -bottom-16 -left-16 h-36 w-36 rounded-full bg-[#ffd0a7]/45" />
      <div className="pointer-events-none absolute -right-12 -top-12 h-28 w-28 rounded-full border-[18px] border-[#ffd4b1]/45" />
      <PageContainer className="relative">
        <div className="home-categories-heading mb-6 flex items-center justify-between gap-4 sm:mb-8">
          <h2 className="home-categories-title relative pb-3 text-2xl font-black tracking-tight text-[#351d0e] after:absolute after:bottom-0 after:left-0 after:h-1 after:w-20 after:rounded-full after:bg-[#ab440d] sm:text-3xl">
            Shop by <span className="text-[#ab440d]">Category</span>
          </h2>
          <button
            type="button"
            aria-expanded={showAll}
            aria-controls="home-categories-list"
            onClick={() => setShowAll((expanded) => !expanded)}
            className="home-categories-toggle group flex shrink-0 items-center gap-2 rounded-full border-2 border-[#ab440d] px-4 py-2 text-sm font-bold text-[#ab440d] transition hover:bg-[#ab440d] hover:text-white sm:px-5 sm:py-2.5 sm:text-base"
          >
            <span className="home-categories-toggle-wide">{showAll ? "Show Less" : "See All Categories"}</span>
            <span className="home-categories-toggle-compact">{showAll ? "Show Less" : "See All"}</span>
            {showAll ? <ChevronDown
              size={18}
              className={`transition-transform group-hover:translate-y-0.5 ${showAll ? "rotate-180" : ""}`}
            /> : <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />}
          </button>
        </div>

        {loading ? (
          <div className="flex gap-3 overflow-hidden sm:gap-4">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="w-[calc((100%-12px)/2)] shrink-0 sm:w-[calc((100%-48px)/4)] lg:w-[calc((100%-80px)/6)] xl:w-[calc((100%-112px)/8)]">
                <div className="aspect-[4/5] animate-pulse rounded-[2rem] bg-[#f1e9df]" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-8 text-center">
            <p className="text-sm font-medium text-red-800">{error}</p>
            <button
              type="button"
              onClick={retryCategories}
              className="mt-4 rounded-lg bg-[#351d0e] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#ab440d]"
            >
              Try again
            </button>
          </div>
        ) : categories.length ? (
          <div
            id="home-categories-list"
            ref={showAll ? null : sliderRef}
            onMouseEnter={() => { isSliderHovered.current = true; }}
            onMouseLeave={() => { isSliderHovered.current = false; }}
            className={showAll
              ? "grid grid-cols-2 gap-3 pb-2 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6 xl:grid-cols-8"
              : "flex snap-x snap-mandatory justify-start gap-3 overflow-x-auto scroll-smooth pb-2 sm:gap-4"}
            aria-label="Furniture categories"
          >
            {categories.map((category, index) => {
              const image = getCategoryImage(category.images);

              return (
                <article
                  key={category.catId || category.id || category.name}
                  className={showAll
                    ? "min-w-0"
                    : "w-[calc((100%-12px)/2)] shrink-0 snap-start sm:w-[calc((100%-48px)/4)] lg:w-[calc((100%-80px)/6)] xl:w-[calc((100%-112px)/8)]"}
                >
                  <Link
                    to={`/shop?category=${encodeURIComponent(category.name)}`}
                    className="home-category-card group block rounded-[2rem] border border-white/80 bg-gradient-to-b from-[#fff2e7] to-[#ffe2ca] px-2 pb-4 pt-3 shadow-[0_10px_28px_rgba(171, 68, 13,0.10)] transition duration-300 hover:shadow-[0_14px_32px_rgba(171, 68, 13,0.18)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ab440d]"
                  >
                    <div className="home-category-image relative mx-auto aspect-square w-[82%] rounded-full border-[5px] border-white bg-[#fff7ee] p-1 shadow-[0_5px_14px_rgba(171, 68, 13,0.16)]">
                      <div className="home-category-image-clip h-full w-full overflow-hidden rounded-full">
                        {image ? (
                          <img
                            src={image}
                            alt=""
                            loading={index < 8 ? "eager" : "lazy"}
                            fetchPriority={index < 2 ? "high" : "auto"}
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-[#a38365]">
                            <Armchair size={46} strokeWidth={1.2} />
                          </div>
                        )}
                      </div>
                      <div className="home-category-icon absolute -bottom-3 left-1/2 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full border-[3px] border-white bg-[#ab440d] text-white shadow-md">
                        <Armchair size={20} strokeWidth={2} />
                      </div>
                    </div>
                    <h3 className="home-category-name mt-6 overflow-hidden truncate whitespace-nowrap text-center text-sm font-bold leading-tight text-[#351d0e] transition-colors group-hover:text-[#ab440d] sm:text-base" title={category.name}>
                      {category.name}
                    </h3>
                  </Link>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d9c4aa] bg-[#fcfaf7] px-5 py-12 text-center">
            <h3 className="text-lg font-semibold text-[#351d0e]">Categories coming soon</h3>
            <p className="mt-2 text-sm text-[#8b735e]">Check back soon to explore our furniture categories.</p>
          </div>
        )}
      </PageContainer>
    </section>
  );
};

export default HomeCategories;
