import { useEffect, useState } from "react";
import { Armchair, ArrowRight, BedDouble, Sofa, Tag, Utensils } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";
import { resolveMediaUrl } from "../../utils/media";
import { getCachedRequest, peekCachedRequest } from "../../utils/requestCache";
import "./OfferBanners.css";

function getBannerDestination(banner) {
  let destination = banner.destination_link;
  if ((!destination || typeof destination !== "string") && banner.destination_links) {
    try {
      const links = typeof banner.destination_links === "string"
        ? JSON.parse(banner.destination_links)
        : banner.destination_links;
      destination = Array.isArray(links) ? links[0]?.url : "";
    } catch (error) {
      console.error("Could not parse offer banner destination links:", error);
    }
  }

  if (typeof destination !== "string" || !destination) return "/shop";
  if (destination.startsWith("/") && !destination.startsWith("//")) return destination;
  if (/^https?:\/\//i.test(destination)) {
    try {
      const url = new URL(destination);
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : "/shop";
    } catch (error) {
      console.error("Invalid offer banner destination URL:", error);
    }
  }
  return "/shop";
}

function getBannerLinks(banner) {
  let links = banner.destination_links;
  if (typeof links === "string") {
    try {
      links = JSON.parse(links);
    } catch (error) {
      console.error("Could not parse offer banner destination links:", error);
      links = [];
    }
  }
  return Array.isArray(links) ? links : [];
}

function getBannerIcon(title) {
  const name = title.toLowerCase();
  if (/dining|kitchen/.test(name)) return Utensils;
  if (/bed|bedroom/.test(name)) return BedDouble;
  if (/living|sofa|lounge/.test(name)) return Sofa;
  return Armchair;
}

function getOfferLabel(banners) {
  const offers = banners
    .map((banner) => (typeof banner.offer === "string" ? banner.offer.trim() : ""))
    .filter(Boolean);
  const percentages = offers
    .map((offer) => Number(offer.match(/(\d+(?:\.\d+)?)\s*%/)?.[1]))
    .filter(Number.isFinite);
  if (percentages.length) return `Up to ${Math.max(...percentages)}% OFF`;
  return offers[0] || "Exclusive deals";
}

const OfferBanners = () => {
  const cachedBanners = peekCachedRequest("home:offer-banners");
  const [banners, setBanners] = useState(cachedBanners || []);
  const [loading, setLoading] = useState(!cachedBanners);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getCachedRequest("home:offer-banners", async () => {
      const { data } = await api.get("/banners/offers");
      if (!Array.isArray(data?.banners)) {
        throw new Error("The server returned an invalid offer banner list.");
      }
      return data.banners;
    })
      .then((items) => {
        if (active) {
          setBanners(items);
          setError("");
        }
      })
      .catch((requestError) => {
        console.error("Could not load homepage offer banners:", requestError);
        if (active) {
          setError(requestError.response?.data?.message || requestError.message || "Could not load offer banners.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (!loading && !error && !banners.length) return null;
  const offerLabel = getOfferLabel(banners);

  return (
    <section aria-label="Furniture collections and offers" className="offer-banners-section">
      <PageContainer className="offer-banners-container">
        <div className="offer-banners-heading">
          <div className="offer-banners-heading-copy">
            <p className="offer-banners-eyebrow">
              Discover your space
              <span aria-hidden="true" />
            </p>
            <div className="offer-banners-title-row">
              <h2 className="offer-banners-title">
                Collections <span>&amp; Offers</span>
              </h2>
              <span className="offer-banners-deal">
                <Tag size={18} aria-hidden="true" />
                {offerLabel}
              </span>
            </div>
            <p className="offer-banners-subtitle">
              Explore handpicked furniture collections with exclusive deals.
            </p>
          </div>
          <Link to="/shop" className="offer-banners-view-all">
            View All Collections
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="offer-banners-grid">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="offer-banner-skeleton animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <p role="alert" className="offer-banners-error">
            {error}
          </p>
        ) : (
          <div className="offer-banners-grid">
            {banners.map((banner) => {
              const destination = getBannerDestination(banner);
              const image = resolveMediaUrl(banner.desktop_image || banner.mobile_image || "");
              const links = getBannerLinks(banner);
              const bannerTitle = typeof banner.title === "string" ? banner.title : "Furniture collection";
              const Icon = getBannerIcon(bannerTitle);
              const theme = /bedroom|bed/.test(bannerTitle.toLowerCase())
                ? "bedroom"
                : /living|sofa|lounge/.test(bannerTitle.toLowerCase())
                  ? "living"
                  : undefined;
              const linkLabel = typeof links[0]?.label === "string" && links[0].label.trim()
                ? links[0].label.trim()
                : "Shop now";
              const content = (
                <>
                  <img
                    src={image}
                    alt=""
                    loading="lazy"
                    className="offer-banner-photo"
                  />
                  <div className="offer-banner-photo-shade" aria-hidden="true" />
                  <div className="offer-banner-panel" data-theme={theme}>
                    <span className="offer-banner-icon" aria-hidden="true">
                      <Icon size={28} strokeWidth={2} />
                    </span>
                    <h3 className="offer-banner-title">{bannerTitle}</h3>
                    {(banner.subtitle || banner.description) && (
                      <p className="offer-banner-description">
                        {banner.subtitle || banner.description}
                      </p>
                    )}
                    <span className="offer-banner-cta">
                      {linkLabel}
                      <ArrowRight size={16} aria-hidden="true" />
                    </span>
                  </div>
                </>
              );

              return (
                <article key={banner.id} className="offer-banner-item">
                  {destination.startsWith("http") ? (
                    <a
                      href={destination}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${bannerTitle} - ${linkLabel}`}
                      className="offer-banner-card group"
                    >
                      {content}
                    </a>
                  ) : (
                    <Link
                      to={destination}
                      aria-label={`${bannerTitle} - ${linkLabel}`}
                      className="offer-banner-card group"
                    >
                      {content}
                    </Link>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </PageContainer>
    </section>
  );
};

export default OfferBanners;
