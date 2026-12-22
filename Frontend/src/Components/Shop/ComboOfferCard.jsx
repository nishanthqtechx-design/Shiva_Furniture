import { useContext } from "react";
import { Armchair, Heart, Minus, Plus, ShoppingBag, ShoppingCart, Star } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../../PrivateRouter/AuthContext";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import { resolveMediaUrl } from "../../utils/media";
import { openBuyNowCheckout } from "../../utils/buyNow";

function getComboImage(combo) {
  let images = combo.images;
  if (typeof images === "string") {
    try {
      images = JSON.parse(images);
    } catch {
      images = [images];
    }
  }
  const imageIndex = Number(combo.main_image_index) || 0;
  const image = Array.isArray(images) ? images[imageIndex] || images[0] : combo.image;
  return resolveMediaUrl(image);
}

function formatPrice(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

export default function ComboOfferCard({ combo, featured = false, offerPage = false }) {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { cart, wishlist, addComboToCart, updateCartQuantity, toggleWishlist } = useContext(StoreContext);
  const image = getComboImage(combo);
  const mrp = Number(combo.mrp) || 0;
  const price = Number(combo.offer_price ?? combo.selling_price) || 0;
  const savings = Math.max(0, mrp - price);
  const discount = mrp > 0 ? Math.round((savings / mrp) * 100) : 0;
  const categoryLabel = String(combo.category || combo.subcategory || "Furniture")
    .replace(/\s+combo$/i, "")
    .trim();
  const isWishlisted = wishlist.some((item) =>
    item.item_type === "combo" && Number(item.combo_id) === Number(combo.id),
  );
  const cartItem = cart.find((item) => Number(item.combo_id) === Number(combo.id));
  const availableStock = Number(cartItem?.available_stock ?? combo.total_stock) || 0;

  return (
    <article className={`group flex h-full flex-col overflow-hidden rounded-2xl border border-[#eee4d8] bg-white shadow-[0_8px_24px_rgba(53,29,14,0.06)] transition duration-300 hover:border-[#d9b48c] hover:shadow-[0_16px_34px_rgba(53,29,14,0.12)] ${featured ? "featured-combo-card" : ""}`}>
      <div className={`relative overflow-hidden bg-[#f7f1e9] ${offerPage ? "aspect-[16/9]" : "aspect-[5/4]"}`}>
        <Link to={`/combo/${combo.id}`} aria-label={`View ${combo.name} details`} className="absolute inset-0">
          {image ? (
            <img
              src={image}
              alt={combo.name}
              loading="lazy"
              className={`h-full w-full transition-[filter] duration-300 group-hover:brightness-105 ${offerPage ? "object-cover" : "object-contain"}`}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[#c7b5a2]">
              <Armchair size={54} strokeWidth={1.2} />
            </div>
          )}
        </Link>
        {discount > 0 && !featured && (
          <span className={`pointer-events-none absolute left-3 top-3 z-10 rounded-full px-3 py-1.5 text-[11px] tracking-wide text-white shadow-sm ${
            offerPage ? "bg-gradient-to-r from-[#ab440d] to-[#ab440d] font-extrabold" : "bg-[#ab440d] font-bold"
          }`}>
            {offerPage ? `SAVE ${discount}%` : `${discount}% OFF`}
          </span>
        )}
        <button
          type="button"
          onClick={() => toggleWishlist({ ...combo, item_type: "combo" })}
          aria-label={isWishlisted ? `Remove ${combo.name} from favorites` : `Add ${combo.name} to favorites`}
          aria-pressed={isWishlisted}
          className={`absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow-sm transition hover:scale-105 ${
            isWishlisted ? "text-rose-600" : "text-[#634d3b] hover:text-rose-600"
          }`}
        >
          <Heart size={18} fill={isWishlisted ? "currentColor" : "none"} />
        </button>
      </div>

      <div className={`flex flex-1 flex-col ${offerPage ? "p-3 sm:p-3.5" : "p-4"}`}>
        <p className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#ab440d]">
          {offerPage ? `${categoryLabel} Combo` : "Furniture combo"}
        </p>
        <h3 className="mt-0.5 truncate whitespace-nowrap text-base font-bold leading-6 text-[#351d0e]" title={combo.name}>
          <Link to={`/combo/${combo.id}`} className="transition hover:text-[#ab440d]">{combo.name}</Link>
        </h3>
        <div className={`combo-card-rating mt-1 flex items-center gap-1.5 text-sm text-[#8b735e] ${featured ? "is-featured" : ""}`}>
          {featured ? (
            <span className="combo-card-stars inline-flex" aria-label={`Rated ${(Number(combo.rating) || 0).toFixed(1)} out of 5`}>
              {Array.from({ length: 5 }, (_, index) => (
                <Star key={index} size={13} className={index < Math.round(Number(combo.rating) || 0) ? "fill-current" : ""} />
              ))}
            </span>
          ) : (
            <Star size={15} className="fill-[#ab440d] text-[#f1d2bf]" />
          )}
          <span className="font-semibold text-[#493522]">{(Number(combo.rating) || 0).toFixed(1)}</span>
          <span className="text-xs">({Number(combo.review_count) || 0} Reviews)</span>
        </div>
        <div className="mt-auto pt-2">
          <div className={`combo-card-price-row flex items-end gap-2 ${featured ? "is-featured" : ""} ${offerPage ? "offer-page-price-row" : ""}`}>
            <div className={offerPage ? "flex min-w-0 items-baseline gap-2" : "min-w-0"}>
              <p className={`text-lg ${offerPage ? "font-extrabold text-[#ab440d]" : "font-bold text-[#ab440d]"}`}>{formatPrice(price)}</p>
              {offerPage && savings > 0 && (
                <p className="text-[11px] text-[#9a8979] line-through">{formatPrice(mrp)}</p>
              )}
              {!offerPage && savings > 0 && (
                <div className="mt-0.5 flex items-center gap-2">
                  <p className="text-xs text-[#9a8979] line-through">{formatPrice(mrp)}</p>
                </div>
              )}
            </div>
            {featured && discount > 0 && (
              <span className="combo-card-discount">{discount}% OFF</span>
            )}
            {offerPage && discount > 0 && (
              <span className="shrink-0 rounded-full bg-[#fff0d9] px-2.5 py-1 text-[10px] font-extrabold text-[#ab440d]">{discount}% OFF</span>
            )}
          </div>
          <div className={`combo-card-actions mt-3 grid grid-cols-2 gap-2 ${featured ? "is-featured" : ""}`}>
            <button
              type="button"
              onClick={async () => {
                if (availableStock <= 0) return;
                openBuyNowCheckout(navigate, {
                  combo_id: combo.id,
                  quantity: 1,
                  name: combo.name,
                  image,
                  price,
                  item_type: "combo",
                  combo_items: Array.isArray(combo.combo_items) ? combo.combo_items : [],
                }, user);
              }}
              disabled={availableStock <= 0}
              aria-label={featured ? `Buy ${combo.name} now` : undefined}
              className={`combo-card-buy-now inline-flex items-center justify-center gap-1.5 rounded-xl px-2 font-bold text-white transition disabled:cursor-not-allowed disabled:bg-[#c7b5a2] ${
                offerPage ? "h-9 text-[11px] bg-gradient-to-r from-[#ab440d] to-[#ab440d] shadow-sm hover:brightness-105" : "h-10 text-xs bg-[#ab440d] hover:bg-[#ab440d]"
              }`}
            >
              {featured || offerPage ? <ShoppingCart size={15} /> : <ShoppingBag size={16} />}
              <span>Buy Now</span>
            </button>
            {cartItem ? (
              <div className="combo-card-quantity inline-flex h-10 items-center justify-between overflow-hidden rounded-xl border-2 border-[#ab440d] bg-white text-[#351d0e]">
                <button type="button" onClick={() => updateCartQuantity(cartItem.id, Number(cartItem.quantity) - 1)} disabled={Number(cartItem.quantity) <= 1} aria-label={`Decrease ${combo.name} quantity`} className="flex h-full w-8 items-center justify-center text-[#ab440d] disabled:opacity-40"><Minus size={14} /></button>
                <span aria-live="polite" className="text-xs font-bold">{cartItem.quantity}</span>
                <button type="button" onClick={() => updateCartQuantity(cartItem.id, Number(cartItem.quantity) + 1)} disabled={Number(cartItem.quantity) >= availableStock} aria-label={`Increase ${combo.name} quantity`} className="flex h-full w-8 items-center justify-center text-[#ab440d] disabled:opacity-40"><Plus size={14} /></button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => addComboToCart(combo)}
                disabled={availableStock <= 0}
                aria-label={featured ? `Add ${combo.name} to cart` : undefined}
                className={`combo-card-add-to-cart inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-2 font-bold text-[#351d0e] transition hover:bg-[#fff3e8] disabled:cursor-not-allowed disabled:border-[#c7b5a2] disabled:text-[#9a8979] ${
                  offerPage ? "h-9 border border-[#ab440d] text-[11px] text-[#ab440d]" : "h-10 border-2 border-[#ab440d] text-xs"
                }`}
              >
                {featured
                  ? <ShoppingCart size={16} className="text-current" />
                  : <ShoppingBag size={16} className="text-[#ab440d]" />}
                <span className="truncate">Add to Cart</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
