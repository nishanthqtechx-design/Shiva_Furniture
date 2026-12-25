import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../api";
import { getCachedRequest, peekCachedRequest } from "../../utils/requestCache";
import PageContainer from "../CommenComponents/PageContainer";
import ComboOfferCard from "../Shop/ComboOfferCard";
import "./FeaturedCombos.css";

function FeaturedCombos() {
  const cachedCombos = peekCachedRequest("home:featured-combos");
  const [combos, setCombos] = useState(cachedCombos || []);
  const [loading, setLoading] = useState(!cachedCombos);
  const [error, setError] = useState("");
  const sliderRef = useRef(null);

  useEffect(() => {
    let active = true;
    getCachedRequest("home:featured-combos", async () => {
      const { data } = await api.get("/combos", { params: { page: 1, limit: 100, status: "Active" } });
      if (!Array.isArray(data?.combos)) {
        throw new Error("The combos response did not contain a combo list.");
      }
      return data.combos.filter((combo) =>
        combo.featured === true || combo.featured === 1,
      );
    })
      .then((featuredCombos) => {
        if (active) setCombos(featuredCombos);
      })
      .catch((requestError) => {
        console.error("Featured combos request failed:", requestError);
        if (active) {
          setError(requestError.response?.data?.message || requestError.message || "Could not load featured combos.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const scrollCombos = (direction) => {
    if (!sliderRef.current) return;
    sliderRef.current.scrollBy({
      left: direction * sliderRef.current.clientWidth * 0.8,
      behavior: "smooth",
    });
  };

  if (!loading && !error && !combos.length) return null;

  return (
    <section aria-label="Featured furniture combos" className="featured-combos-section">
      <PageContainer>
        <div className="featured-combos-layout">
          <div className="featured-combos-intro">
            <p className="featured-combos-eyebrow">
              Designed to go together
              <span aria-hidden="true" />
            </p>
            <h2 className="featured-combos-title">
              Featured <span>Combos</span>
            </h2>
            <p className="featured-combos-description">
              Complete your space and save with a curated bundle.
            </p>
            <Link to="/combo" className="featured-combos-view-all">
              View All Combos
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>

          <div className="featured-combos-main">
            <div className="featured-combos-controls">
              <button
                type="button"
                onClick={() => scrollCombos(-1)}
                aria-label="Scroll to previous combos"
                className="featured-combos-arrow"
              >
                <ArrowLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => scrollCombos(1)}
                aria-label="Scroll to more combos"
                className="featured-combos-arrow"
              >
                <ArrowRight size={18} />
              </button>
            </div>

            {loading ? (
              <div className="featured-combos-loading">
                {Array.from({ length: 5 }, (_, index) => (
                  <div key={index} className="featured-combo-skeleton">
                    <div className="animate-pulse bg-[#f1e9df]" />
                    <div className="space-y-3 p-4">
                      <div className="h-3 w-1/3 animate-pulse rounded bg-[#f1e9df]" />
                      <div className="h-5 w-3/4 animate-pulse rounded bg-[#f1e9df]" />
                      <div className="h-9 animate-pulse rounded bg-[#f1e9df]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <p role="alert" className="featured-combos-error">{error}</p>
            ) : (
              <div
                ref={sliderRef}
                className="featured-combos-track"
                aria-label="Featured combos"
              >
                {combos.map((combo) => (
                  <div key={combo.id} className="featured-combo-item">
                    <ComboOfferCard combo={combo} featured />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </PageContainer>
    </section>
  );
}

export default FeaturedCombos;
