import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BedDouble,
  BookOpen,
  Gift,
  Home,
  Package,
  Percent,
  ShieldCheck,
  Sofa,
  Truck,
  Umbrella,
  Utensils,
} from "lucide-react";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";
import ComboOfferCard from "./ComboOfferCard";

const COMBO_CATEGORIES = [
  { label: "All Combos", icon: Package, terms: [] },
  { label: "Living Room", icon: Sofa, terms: ["living"] },
  { label: "Bedroom", icon: BedDouble, terms: ["bedroom", "bed"] },
  { label: "Dining", icon: Utensils, terms: ["dining"] },
  { label: "Study", icon: BookOpen, terms: ["study", "office", "bookshelf", "desk"] },
  { label: "Outdoor", icon: Umbrella, terms: ["outdoor", "garden", "patio"] },
];

function ComboOffers() {
  const [combos, setCombos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Combos");

  useEffect(() => {
    let active = true;
    api.get("/combos", { params: { page: 1, limit: 100, status: "Active" } })
      .then(({ data }) => {
        if (!Array.isArray(data?.combos)) {
          throw new Error("The combos response did not contain a combo list.");
        }
        const today = new Date().toISOString().slice(0, 10);
        const availableCombos = data.combos.filter((combo) => {
          if (combo.offer_product === false || combo.offer_product === 0) return false;
          if (combo.offer_start_date && combo.offer_start_date > today) return false;
          if (combo.offer_end_date && combo.offer_end_date < today) return false;
          return true;
        });
        if (active) setCombos(availableCombos);
      })
      .catch((requestError) => {
        console.error("Combo offers request failed:", requestError);
        if (active) {
          setError(requestError.response?.data?.message || requestError.message || "Could not load combo offers.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const visibleCombos = useMemo(() => {
    const category = COMBO_CATEGORIES.find((item) => item.label === activeCategory);
    if (!category || category.terms.length === 0) return combos;
    return combos.filter((combo) => {
      const searchableText = [combo.category, combo.subcategory, combo.name]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return category.terms.some((term) => searchableText.includes(term));
    });
  }, [activeCategory, combos]);

  return (
    <main className="min-h-[60vh] bg-[#fffaf5] text-[#351d0e]">
      <section className="relative isolate h-[140px] overflow-hidden border-b border-[#efd8c0] bg-[#fff1e2] sm:h-[160px] md:h-[170px] lg:h-[180px]">
        <img
          src="/images/pageheader.webp"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-[#fff3e3]/45 via-[#fff3e3]/30 to-[#fff3e3]/30" />
        <PageContainer className="h-full">
          <div className="relative flex h-full items-center py-2">
            <div className="max-w-[570px]">
              <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-xs font-medium text-[#765d49] sm:text-sm">
                <Home size={15} aria-hidden="true" />
                <span>Home</span>
                <ArrowRight size={13} aria-hidden="true" />
                <span className="font-semibold text-[#ab440d]">Combo Offers</span>
              </nav>
              <div className="flex items-start gap-3">
                <Gift size={36} className="mt-1 shrink-0 text-[#ab440d] sm:size-11" aria-hidden="true" />
                <div>
                  <h1 className="text-3xl font-extrabold tracking-tight text-[#351d0e] sm:text-5xl">
                    Combo <span className="text-[#ab440d]">Offers</span>
                  </h1>
                  <p className="mt-2 max-w-md text-sm leading-6 text-[#725d4b] sm:text-base">
                    Save more with our specially curated furniture combos for every home.
                  </p>
                </div>
              </div>
              <div className="mt-4 flex w-fit flex-wrap items-center gap-x-4 gap-y-2 rounded-full border border-white/80 bg-white/70 px-4 py-2.5 shadow-sm backdrop-blur sm:gap-x-5 sm:px-5">
                <span className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#493522] sm:text-xs">
                  <Percent size={18} className="text-[#ab440d]" /> Greater Savings
                </span>
                <span className="h-5 w-px bg-[#ead6c2]" aria-hidden="true" />
                <span className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#493522] sm:text-xs">
                  <Truck size={19} className="text-[#ab440d]" /> Free Delivery
                </span>
                <span className="hidden h-5 w-px bg-[#ead6c2] sm:block" aria-hidden="true" />
                <span className="hidden items-center gap-2 text-xs font-semibold text-[#493522] sm:inline-flex">
                  <ShieldCheck size={18} className="text-[#ab440d]" /> Premium Quality
                </span>
              </div>
            </div>
            <div className="absolute right-[4%] top-1/2 hidden h-32 w-32 -translate-y-1/2 flex-col items-center justify-center rounded-full border-[5px] border-[#ab440d] bg-gradient-to-br from-[#ab440d] to-[#ab440d] text-center text-white shadow-[0_8px_24px_rgba(171, 68, 13,0.28)] lg:flex">
              <span className="text-xs font-bold">Combo Deals</span>
              <span className="mt-1 text-[11px] text-[#ffe0a0]">Up to</span>
              <strong className="text-3xl font-black leading-none">40%</strong>
              <span className="text-xs font-extrabold">OFF</span>
            </div>
          </div>
        </PageContainer>
      </section>

      <section className="py-7 sm:py-8">
        <PageContainer>
          <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#ab440d]">Best value, together</p>
              <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-[#351d0e] sm:text-4xl">
                Furniture <span className="text-[#ab440d]">Combos</span>
              </h2>
              <p className="mt-1 text-sm text-[#806d5d] sm:text-base">Hand-picked furniture sets that bring style, comfort and savings.</p>
            </div>
            <div role="group" aria-label="Filter combo offers by room" className="flex max-w-full gap-2 overflow-x-auto pb-1 xl:justify-end">
              {COMBO_CATEGORIES.map(({ label, icon: Icon }) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={activeCategory === label}
                  onClick={() => setActiveCategory(label)}
                  className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-xs font-bold transition ${
                    activeCategory === label
                      ? "bg-gradient-to-r from-[#ab440d] to-[#ab440d] text-white shadow-[0_5px_13px_rgba(171, 68, 13,0.2)]"
                      : "border border-[#f1e7dd] bg-white text-[#493522] shadow-sm hover:border-[#edc9a9] hover:bg-[#fff3e8]"
                  }`}
                >
                  <Icon size={16} aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
              {Array.from({ length: 5 }, (_, index) => (
                <div key={index} className="aspect-[4/5] animate-pulse rounded-2xl bg-[#f1e9df]" />
              ))}
            </div>
          ) : error ? (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-6 text-center text-sm text-red-800">{error}</p>
          ) : visibleCombos.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
              {visibleCombos.map((combo) => <ComboOfferCard key={combo.id} combo={combo} offerPage />)}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#d9c4aa] bg-white px-5 py-14 text-center">
              <h3 className="text-lg font-semibold text-[#351d0e]">
                {combos.length ? `No ${activeCategory.toLowerCase()} combos available` : "No combo offers are available right now"}
              </h3>
              <p className="mt-2 text-sm text-[#8b735e]">
                {combos.length ? "Choose another room category to explore our furniture bundles." : "Check back soon for special furniture bundles."}
              </p>
              {combos.length > 0 && activeCategory !== "All Combos" && (
                <button type="button" onClick={() => setActiveCategory("All Combos")} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#ab440d] hover:underline">
                  Show all combos <ArrowRight size={15} />
                </button>
              )}
            </div>
          )}
        </PageContainer>
      </section>
    </main>
  );
}

export default ComboOffers;
