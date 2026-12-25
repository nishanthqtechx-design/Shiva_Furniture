import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Armchair,
  BadgeCheck,
  BedDouble,
  ClipboardCheck,
  Coffee,
  Quote,
  Star,
  Tv,
  UserRound,
  UsersRound,
  Utensils,
} from "lucide-react";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";
import { resolveMediaUrl } from "../../utils/media";
import { getCachedRequest, peekCachedRequest } from "../../utils/requestCache";

const HomeReviews = () => {
  const cachedReviews = peekCachedRequest("home:published-reviews");
  const [reviews, setReviews] = useState(cachedReviews || []);
  const [loading, setLoading] = useState(!cachedReviews);
  const [error, setError] = useState("");
  const [activeDot, setActiveDot] = useState(0);
  const sliderRef = useRef(null);
  const loopStartRef = useRef(null);
  const dotCount = Math.min(4, Math.max(1, reviews.length));
  const displayedReviews = reviews.length > 1 ? [...reviews, ...reviews] : reviews;
  const averageRating = reviews.length
    ? (reviews.reduce((total, review) => total + Number(review.rating || 0), 0) / reviews.length).toFixed(1)
    : "0.0";
  const satisfaction = reviews.length
    ? Math.round((reviews.filter((review) => Number(review.rating) >= 4).length / reviews.length) * 100)
    : 0;

  useEffect(() => {
    let active = true;
    getCachedRequest("home:published-reviews", async () => {
      const { data } = await api.get("/reviews/published");
      if (!Array.isArray(data?.reviews)) {
        throw new Error("The server returned an invalid review list.");
      }
      return data.reviews;
    })
      .then((items) => {
        if (active) setReviews(items);
      })
      .catch((requestError) => {
        console.error("Could not load homepage reviews:", requestError);
        if (active) {
          setError(requestError.response?.data?.message || requestError.message || "Could not load customer reviews.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const scrollReviews = (direction) => {
    if (!sliderRef.current) return;
    const firstCard = sliderRef.current.firstElementChild;
    if (!firstCard) return;
    const gap = Number.parseFloat(window.getComputedStyle(sliderRef.current).columnGap) || 0;
    sliderRef.current.scrollBy({
      left: direction * (firstCard.getBoundingClientRect().width + gap),
      behavior: "smooth",
    });
  };

  const scrollToDot = (index) => {
    const slider = sliderRef.current;
    if (!slider) return;
    const loopStart = loopStartRef.current;
    const cycleWidth = loopStart && slider.firstElementChild
      ? loopStart.getBoundingClientRect().left - slider.firstElementChild.getBoundingClientRect().left + slider.scrollLeft
      : slider.scrollWidth - slider.clientWidth;
    const maxScrollLeft = Math.max(0, Math.min(slider.scrollWidth - slider.clientWidth, cycleWidth - slider.clientWidth));
    slider.scrollTo({
      left: dotCount > 1 ? (index / (dotCount - 1)) * maxScrollLeft : 0,
      behavior: "smooth",
    });
    setActiveDot(index);
  };

  const updateActiveDot = () => {
    const slider = sliderRef.current;
    if (!slider) return;
    const loopStart = loopStartRef.current;
    const firstCard = slider.firstElementChild;
    const cycleWidth = loopStart && firstCard
      ? loopStart.getBoundingClientRect().left - firstCard.getBoundingClientRect().left + slider.scrollLeft
      : slider.scrollWidth - slider.clientWidth;
    if (loopStart && slider.scrollLeft >= cycleWidth - 1) {
      slider.style.scrollBehavior = "auto";
      slider.scrollLeft = 0;
      slider.style.scrollBehavior = "";
      setActiveDot(0);
      return;
    }
    const maxScrollLeft = Math.max(0, Math.min(slider.scrollWidth - slider.clientWidth, cycleWidth - slider.clientWidth));
    setActiveDot(maxScrollLeft > 0
      ? Math.min(dotCount - 1, Math.round((slider.scrollLeft / maxScrollLeft) * (dotCount - 1)))
      : 0);
  };

  useEffect(() => {
    if (
      loading ||
      error ||
      reviews.length < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      const slider = sliderRef.current;
      const currentCard = slider?.firstElementChild;
      if (!slider || !currentCard) return;

      const loopStart = loopStartRef.current;
      if (!loopStart) return;
      const cycleWidth = loopStart.getBoundingClientRect().left - currentCard.getBoundingClientRect().left + slider.scrollLeft;
      const maxScrollLeft = Math.min(slider.scrollWidth - slider.clientWidth, cycleWidth);
      if (maxScrollLeft <= 0) return;

      const gap = Number.parseFloat(window.getComputedStyle(slider).columnGap) || 0;
      const nextScrollLeft = slider.scrollLeft + currentCard.getBoundingClientRect().width + gap;
      slider.scrollTo({ left: Math.min(nextScrollLeft, maxScrollLeft), behavior: "smooth" });
    }, 4000);

    return () => window.clearInterval(timer);
  }, [error, loading, reviews.length]);

  if (!loading && !error && !reviews.length) return null;

  return (
    <section aria-label="Customer reviews" className="bg-[#fff9f5] py-9 sm:py-12">
      <PageContainer>
        <div className="mb-6 flex flex-col justify-between gap-5 lg:mb-7 lg:flex-row lg:items-center">
          <div>
            <p className="flex items-center gap-3 text-xs font-extrabold uppercase tracking-wide text-[#34251e] sm:text-sm">
              <UsersRound size={20} className="fill-[#ab440d] text-[#ab440d]" />
              Loved by our customers
              <span className="h-[2px] w-20 bg-gradient-to-r from-[#ab440d] to-[#ffd5b5]" />
            </p>
            <h2 className="mt-1 text-[32px] font-black leading-tight tracking-tight text-[#54240f] sm:text-[40px]">
              Customer <span className="text-[#ab440d]">Reviews</span>
            </h2>
            <p className="mt-1 text-sm text-[#312a26] sm:text-base">Real experiences from people who chose Shiva Furniture&apos;s for their home.</p>
          </div>
          {!loading && !error && reviews.length > 0 && (
            <div className="flex w-full items-center justify-between gap-4 rounded-full border border-[#ffdec9] bg-[#fff4ec] px-5 py-3 shadow-[0_8px_20px_rgba(171, 68, 13,0.08)] lg:w-auto lg:min-w-[550px] lg:px-8">
              <div className="min-w-[145px]">
                <p className="text-[36px] font-black leading-none text-[#5b2b14]">
                  {averageRating}<span className="text-[22px]">/5</span>
                </p>
                <div className="mt-1 flex gap-0.5 text-[#f1d2bf]" aria-label={`${averageRating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star key={index} size={19} className="fill-current" />
                  ))}
                </div>
              </div>
              <div className="h-12 w-px bg-[#ab440d]" />
              <div className="flex items-center gap-3">
                <ClipboardCheck size={38} className="shrink-0 text-[#ab440d]" />
                <div>
                  <p className="text-xl font-black leading-tight text-[#572b16]">{reviews.length}</p>
                  <p className="text-xs text-[#382820] sm:text-sm">Published Reviews</p>
                </div>
              </div>
              <div className="hidden h-12 w-px bg-[#ab440d] sm:block" />
              <div className="hidden items-center gap-3 sm:flex">
                <BadgeCheck size={40} className="shrink-0 text-[#ab440d]" />
                <div>
                  <p className="text-xl font-black leading-tight text-[#572b16]">{satisfaction}%</p>
                  <p className="text-sm text-[#382820]">Customer Satisfaction</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="h-[264px] w-[min(85vw,400px)] shrink-0 animate-pulse rounded-[24px] border border-[#f5dfd0] bg-white sm:w-[calc((100%-1rem)/2)] xl:w-[calc((100%-3rem)/4)]" />
            ))}
          </div>
        ) : error ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-800">
            {error}
          </p>
        ) : (
          <div className="relative">
            {!loading && !error && reviews.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => scrollReviews(-1)}
                  aria-label="Scroll to previous reviews"
                  className="absolute -left-3 top-1/2 z-10 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-[#ffeadc] bg-white text-[#ab440d] shadow-[0_6px_16px_rgba(91,43,20,0.12)] transition hover:bg-[#ab440d] hover:text-white sm:-left-4"
                >
                  <ArrowLeft size={23} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollReviews(1)}
                  aria-label="Scroll to more reviews"
                  className="absolute -right-3 top-1/2 z-10 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-[#ab440d] text-white shadow-[0_6px_16px_rgba(91,43,20,0.15)] transition hover:bg-[#ab440d] sm:-right-4"
                >
                  <ArrowRight size={23} />
                </button>
              </>
            )}
            <div
              ref={sliderRef}
              onScroll={updateActiveDot}
              className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-3"
              aria-label="Customer reviews"
            >
            {displayedReviews.map((review, index) => {
              const isLoopCopy = index >= reviews.length;
              const productName = review.product_name || review.combo_name;
              const normalizedProductName = (productName || "").toLowerCase();
              const ProductIcon = normalizedProductName.includes("bed")
                ? BedDouble
                : normalizedProductName.includes("tv") || normalizedProductName.includes("entertainment")
                  ? Tv
                  : normalizedProductName.includes("dining") || normalizedProductName.includes("table set")
                    ? Utensils
                    : normalizedProductName.includes("coffee")
                      ? Coffee
                      : Armchair;
              return (
              <div
                key={`${review.id}-${isLoopCopy ? "loop" : "original"}`}
                ref={isLoopCopy && index === reviews.length ? loopStartRef : undefined}
                aria-hidden={isLoopCopy || undefined}
                className="w-[min(85vw,400px)] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]"
              >
                <article className="flex min-h-[264px] h-full flex-col rounded-[24px] border border-[#f6e1d3] bg-[linear-gradient(145deg,#fffdfa_0%,#fffaf6_100%)] p-4 shadow-[0_9px_20px_rgba(171, 68, 13,0.10)] sm:p-5">
                  <div className="flex items-center gap-2">
                    <Quote size={32} className="fill-[#ab440d] text-[#ab440d]" />
                    <div className="flex items-center gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }, (_, index) => (
                        <Star
                          key={index}
                          size={20}
                          className={index < Number(review.rating) ? "fill-[#ab440d] text-[#f1d2bf]" : "fill-[#d7d4d1] text-[#d7d4d1]"}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="mt-2 flex-1 text-[15px] leading-[1.55] text-[#211d1a] sm:text-base">“{review.comment}”</p>

                  {review.review_image && (
                    <img
                      src={resolveMediaUrl(review.review_image)}
                      alt={`Customer photo for ${review.product_name || "furniture"} review`}
                      loading="lazy"
                      className="mt-3 h-12 w-16 rounded-lg object-cover"
                    />
                  )}

                  {review.admin_reply && (
                    <div className="mt-3 rounded-lg border-l-2 border-[#ab440d] bg-[#fff2e8] px-3 py-2">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-[#ab440d]">Shiva Furniture&apos;s reply</p>
                      <p className="mt-1 line-clamp-2 text-xs leading-4 text-[#44342a]">{review.admin_reply}</p>
                    </div>
                  )}

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#f1e4da] pt-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-[#ffddc3] bg-[#fff0e4] text-[#ab440d]">
                        <UserRound size={32} strokeWidth={1.7} />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1 truncate text-sm font-extrabold text-[#191715] sm:text-base">
                          {review.user_name}
                          <BadgeCheck size={18} className="shrink-0 fill-[#ab440d] text-white" />
                        </p>
                        {productName && <p className="mt-1 line-clamp-2 text-xs leading-4 text-[#25201d]">Purchased: {productName}</p>}
                      </div>
                    </div>
                    {productName && (
                      <span className="grid h-[62px] w-[66px] shrink-0 place-items-center rounded-2xl bg-[#fff0e4] text-[#ab440d]">
                        <ProductIcon size={40} strokeWidth={1.8} />
                      </span>
                    )}
                  </div>
                </article>
              </div>
            );
            })}
          </div>
          {!loading && !error && reviews.length > 1 && (
            <div className="mt-4 flex justify-center gap-3" aria-label="Review pages">
              {Array.from({ length: dotCount }, (_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => scrollToDot(index)}
                  aria-label={`Go to review page ${index + 1}`}
                  aria-current={activeDot === index ? "true" : undefined}
                  className={`h-3.5 w-3.5 rounded-full transition ${activeDot === index ? "bg-[#ab440d]" : "bg-[#ffd9bf] hover:bg-[#ab440d]"}`}
                />
              ))}
            </div>
          )}
          </div>
        )}
      </PageContainer>
    </section>
  );
};

export default HomeReviews;
