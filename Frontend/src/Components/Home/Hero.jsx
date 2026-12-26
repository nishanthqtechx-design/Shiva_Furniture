import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../api";
import { resolveMediaUrl } from "../../utils/media";
import { getCachedRequest, peekCachedRequest } from "../../utils/requestCache";
import { readPublicContentCache, writePublicContentCache } from "../../utils/publicContentCache";
import PageContainer from "../CommenComponents/PageContainer";
import "./Hero.css";

function getBannerLinks(banner) {
  let links = banner.destination_links;
  if (typeof links === "string") {
    try {
      links = JSON.parse(links);
    } catch (error) {
      console.error("Could not parse hero banner destination links:", error);
      links = [];
    }
  }

  const validLinks = Array.isArray(links)
    ? links.filter((link) => {
      if (!link || typeof link.label !== "string" || typeof link.url !== "string") return false;
      return link.url.startsWith("/") && !link.url.startsWith("//") ||
        /^https?:\/\//i.test(link.url);
    })
    : [];

  if (validLinks.length) return validLinks.slice(0, 2);
  if (typeof banner.destination_link === "string" && banner.destination_link.startsWith("/")) {
    return [{ label: "Shop now", url: banner.destination_link }];
  }
  return [{ label: "Explore collections", url: "/shop" }];
}

const Hero = () => {
  const cachedBanners = peekCachedRequest("home:hero-banners");
  const [storedBanners] = useState(() => readPublicContentCache(
    "hero-banners",
    (value) => Array.isArray(value?.banners),
  ));
  const initialBanners = cachedBanners?.banners || storedBanners?.banners || [];
  const hasInitialBanners = useRef(Boolean(cachedBanners || storedBanners));
  const [banners, setBanners] = useState(initialBanners);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [failedImageId, setFailedImageId] = useState(null);
  const [loading, setLoading] = useState(!cachedBanners && !storedBanners);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [hasFocus, setHasFocus] = useState(false);
  const [isTouching, setIsTouching] = useState(false);
  const touchStart = useRef(null);

  useEffect(() => {
    let active = true;

    const fetchBanners = async () => {
      if (!peekCachedRequest("home:hero-banners") && !hasInitialBanners.current) setLoading(true);
      setLoadError("");
      try {
        const data = await getCachedRequest(
          "home:hero-banners",
          async () => (await api.get("/banners/hero")).data,
          { force: retryCount > 0 },
        );
        if (!Array.isArray(data?.banners)) {
          throw new Error("The server returned an invalid hero banner list.");
        }
        if (active) {
          setBanners(data.banners);
          setCurrentIndex(0);
          hasInitialBanners.current = true;
          writePublicContentCache("hero-banners", data);
        }
      } catch (error) {
        console.error("Could not load homepage hero banners:", error);
        if (active && !hasInitialBanners.current) {
          setBanners([]);
          setLoadError("Featured banners could not be loaded.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchBanners();
    return () => {
      active = false;
    };
  }, [retryCount]);

  useEffect(() => {
    if (
      loading ||
      loadError ||
      banners.length < 2 ||
      hasFocus ||
      isTouching ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setCurrentIndex((index) => (index + 1) % banners.length);
    }, 6000);

    return () => window.clearInterval(timer);
  }, [banners.length, hasFocus, isTouching, loadError, loading]);

  useEffect(() => {
    const isMobileViewport = window.matchMedia("(max-width: 640px)").matches;
    const imageUrls = [...new Set(banners.slice(1)
      .map((item) => (
        isMobileViewport && item?.mobile_image
          ? item.mobile_image
          : item?.desktop_image
      ))
      .filter(Boolean)
      .map(resolveMediaUrl))];
    const preloadedImages = imageUrls.map((src) => {
      const image = new Image();
      image.fetchPriority = "low";
      image.decoding = "async";
      image.src = src;
      return image;
    });

    return () => {
      preloadedImages.forEach((image) => {
        image.onload = null;
        image.onerror = null;
      });
    };
  }, [banners]);

  const banner = banners[currentIndex];
  const links = useMemo(() => banner ? getBannerLinks(banner) : [], [banner]);
  const headingWords = (banner?.title || "").trim().split(/\s+/);
  const headingAccent = headingWords.pop();
  const headingLead = headingWords.join(" ");
  const imageFailed = banner && failedImageId === banner.id;
  const desktopImage = imageFailed
    ? ""
    : resolveMediaUrl(banner?.desktop_image || "");
  const mobileImage = imageFailed
    ? ""
    : resolveMediaUrl(banner?.mobile_image || banner?.desktop_image || "");

  const handleTouchStart = (event) => {
    if (banners.length < 2 || !event.touches[0]) return;
    touchStart.current = {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
    };
    setIsTouching(true);
  };

  const handleTouchEnd = (event) => {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;
    setIsTouching(false);
    if (!start || !touch || banners.length < 2) return;

    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) <= Math.abs(deltaY)) return;

    setCurrentIndex((index) =>
      (index + (deltaX < 0 ? 1 : -1) + banners.length) % banners.length
    );
  };

  const renderLink = (link, index) => {
    const className = index === 0
      ? "group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      : "inline-flex items-center rounded-full border border-[#8b735e] bg-white/80 px-6 py-3.5 text-sm font-bold text-secondary-dark transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";
    const content = (
      <>
        {link.label}
        {index === 0 && <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />}
      </>
    );

    return /^https?:\/\//i.test(link.url)
      ? <a key={`${link.url}-${index}`} href={link.url} target="_blank" rel="noreferrer" className={className}>{content}</a>
      : <Link key={`${link.url}-${index}`} to={link.url} className={className}>{content}</Link>;
  };

  return (
    <>
      <section
        aria-label="Featured furniture promotions"
        aria-roledescription="carousel"
        className="hero-section relative isolate touch-pan-y overflow-hidden text-secondary-dark"
        onFocusCapture={() => setHasFocus(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false);
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <PageContainer className="hero-page-container">
          <div className="hero-banner-shell">
            {banner && !imageFailed && (
              <picture className="hero-banner-picture">
                {banner.mobile_image && <source media="(max-width: 640px)" srcSet={mobileImage} />}
                <img
                  key={banner.id}
                  src={desktopImage}
                  alt=""
                  className="hero-banner-image"
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  onError={() => {
                    if (!imageFailed) {
                      console.error("Could not load hero banner image:", banner.desktop_image);
                      setFailedImageId(banner.id);
                    }
                  }}
                />
              </picture>
            )}
            <div className="hero-image-overlay" aria-hidden="true" />
            <div className="hero-copy">
            {loading ? (
              <p role="status" className="hero-status text-sm font-semibold text-secondary-dark/75">Loading featured furniture...</p>
            ) : loadError ? (
              <div role="alert" className="hero-message max-w-xl">
                <p className="text-3xl font-black text-secondary-dark sm:text-4xl">Discover furniture made for living.</p>
                <p className="mt-3 text-secondary-dark/75">{loadError}</p>
                <button
                  type="button"
                  onClick={() => setRetryCount((count) => count + 1)}
                  className="mt-6 rounded-full bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-dark"
                >
                  Try again
                </button>
              </div>
            ) : banner ? (
              <div key={banner.id} className="hero-message max-w-xl animate-in fade-in">
                <p className="hero-kicker mb-5 inline-flex items-center gap-2 rounded-full border border-[#d9c4aa] bg-white/80 px-4 py-2 text-xs font-semibold tracking-[0.16em] text-secondary-dark">
                  <span className="hero-kicker-dot h-2 w-2 rounded-full bg-primary" />
                  Q LIVING FURNITURE
                </p>
                <h1 className="hero-title text-3xl font-black leading-[1.1] tracking-tight text-secondary-dark sm:text-4xl lg:text-5xl">
                  {headingLead && `${headingLead} `}
                  <span className="text-primary">{headingAccent}</span>
                </h1>
                {banner.subtitle && (
                  <p className="hero-subtitle mt-5 max-w-lg text-lg font-semibold leading-7 text-primary-dark sm:text-xl">
                    {banner.subtitle}
                  </p>
                )}
                {banner.description && (
                  <p className="hero-description mt-2 line-clamp-2 max-w-lg text-sm leading-6 text-secondary-dark/80 sm:text-base">
                    {banner.description}
                  </p>
                )}
                <div className="hero-links mt-8 flex flex-wrap items-center gap-3">
                  {links.map(renderLink)}
                </div>
              </div>
            ) : (
              <div className="hero-message max-w-xl">
                <p className="text-3xl font-black text-secondary-dark sm:text-4xl">Your home, your kind of comfort.</p>
                <p className="mt-3 text-secondary-dark/75">There are no published hero banners right now.</p>
                <Link to="/shop" className="mt-6 inline-flex rounded-full bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-dark">
                  Explore furniture
                </Link>
              </div>
            )}
            </div>

            {!loading && !loadError && banners.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Show previous promotion"
                  onClick={() => setCurrentIndex((index) => (index - 1 + banners.length) % banners.length)}
                  className="hero-arrow hero-arrow-previous"
                >
                  <ChevronLeft size={22} />
                </button>
                <button
                  type="button"
                  aria-label="Show next promotion"
                  onClick={() => setCurrentIndex((index) => (index + 1) % banners.length)}
                  className="hero-arrow hero-arrow-next"
                >
                  <ChevronRight size={22} />
                </button>
                <div className="hero-pagination" aria-label="Choose promotion">
                  {banners.map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`Show promotion ${index + 1}`}
                      aria-current={currentIndex === index ? "true" : undefined}
                      onClick={() => setCurrentIndex(index)}
                      className={`hero-pagination-dot${currentIndex === index ? " is-active" : ""}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </PageContainer>
      </section>
    </>
  );
};

export default Hero;