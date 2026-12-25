import { useContext } from "react";
import { Armchair, Award, Heart, Layers, Minus, Plus, ShieldCheck, ShoppingBag, ShoppingCart, Star, Tag, TrendingUp, Truck, Wrench } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../../PrivateRouter/AuthContext";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import { resolveMediaUrl } from "../../utils/media";
import {
  getProductVariantMrp,
  getProductVariantPrice,
  getVariantIdentity,
} from "../../utils/productVariants";
import { getDefaultProductVariantSelection, getProductStock } from "../../utils/stock";
import { openBuyNowCheckout } from "../../utils/buyNow";

function getProductImage(product, variant) {
  let images = product.images;
  if (typeof images === "string") {
    try {
      images = JSON.parse(images);
    } catch {
      images = [images];
    }
  }

  const imageIndex = Number(product.main_image_index) || 0;
  const galleryImage = Array.isArray(images) ? images[imageIndex] || images[0] : "";
  const image = variant?.image || variant?.images?.[0] ||
    galleryImage || product.image ||
    product.variants?.find((item) => item.image || item.images?.length)?.image;
  return resolveMediaUrl(image);
}

function getProductPath(product) {
  const identifier = String(product.url_slug || product.id || product.product_id || "");
  return `/products/${encodeURIComponent(identifier)}`;
}

function formatPrice(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function getComboItemCount(product) {
  return Array.isArray(product.combo_items) ? product.combo_items.length : 0;
}

function isEnabled(value) {
  return value === true || value === 1 || value === "1" || value === "true";
}

function getOfferFeatures(product) {
  const features = [];
  const material = product.material_type || product.material;
  if (typeof material === "string" && material.trim()) {
    features.push({ label: material.trim(), Icon: Layers });
  }
  const warranty = String(product.warranty_period || "").trim();
  if (warranty) {
    features.push({ label: `${warranty} Warranty`, Icon: ShieldCheck });
  }
  if (isEnabled(product.free_delivery)) {
    features.push({ label: "Free Delivery", Icon: Truck });
  } else if (isEnabled(product.delivery_available)) {
    features.push({ label: "Delivery Available", Icon: Truck });
  }
  if (isEnabled(product.assembly_required)) {
    features.push({ label: "Assembly Required", Icon: Wrench });
  }
  if (typeof product.finish_type === "string" && product.finish_type.trim()) {
    features.push({ label: product.finish_type.trim(), Icon: Award });
  }
  return features.slice(0, 3);
}

function getOfferBadge(product, discount) {
  if (isEnabled(product.trending_product)) return { label: "Trending", Icon: TrendingUp };
  if (isEnabled(product.featured)) return { label: "Featured", Icon: Award };
  if (discount >= 15) return { label: "Best Value", Icon: Tag };
  return { label: "Special Offer", Icon: Tag };
}

export default function ProductCard({
  product,
  compact = false,
  featured = false,
  catalog = false,
  inlineDiscount = false,
  offerPresentation = false,
  imagePriority = false,
}) {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { cart, wishlist, addToCart, updateCartQuantity, toggleWishlist } = useContext(StoreContext);
  const productId = product.id ?? product.product_id;
  const productPath = getProductPath(product);
  const { variant: defaultVariant, size: defaultVariantSize } = getDefaultProductVariantSelection(product);
  const image = getProductImage(product, defaultVariant);
  const defaultVariantColor = getVariantIdentity(defaultVariant);
  const price = getProductVariantPrice(product, defaultVariant);
  const mrp = getProductVariantMrp(product, defaultVariant);
  const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const isCombo = product.product_type === "Combo Product";
  const comboItemCount = getComboItemCount(product);
  const offerFeatures = offerPresentation ? getOfferFeatures(product) : [];
  const offerBadge = offerPresentation ? getOfferBadge(product, discount) : null;
  const OfferBadgeIcon = offerBadge?.Icon;
  const availableStock = getProductStock(product, defaultVariant, defaultVariantSize);
  const stock = availableStock;
  const rating = Number(product.rating) || 0;
  const isWishlisted = wishlist.some((item) =>
    String(item.product_id ?? item.productId ?? item.id) === String(productId),
  );
  const cartItem = cart.find((item) =>
    String(item.product_id ?? item.productId ?? item.id) === String(productId) &&
    String(item.colorName || item.variant_color || "Default").trim().toLowerCase() === defaultVariantColor.trim().toLowerCase() &&
    String(item.size || item.variant_size || "Free Size").trim().toLowerCase() === defaultVariantSize.trim().toLowerCase(),
  );

  return (
    <article className={`group product-card flex h-full flex-col overflow-hidden border border-[#eee4d8] bg-white transition duration-300 hover:border-[#d9b48c] hover:shadow-[0_16px_34px_rgba(53,29,14,0.12)] ${featured ? "featured-product-card" : ""} ${catalog ? "catalog-product-card" : ""} ${offerPresentation ? "offer-product-card" : ""} ${compact ? "rounded-xl shadow-[0_3px_12px_rgba(53,29,14,0.05)]" : "rounded-2xl shadow-[0_8px_24px_rgba(53,29,14,0.06)]"}`}>
      <div className="product-card-image relative aspect-[5/4] overflow-hidden bg-[#f7f1e9]">
        <Link to={productPath} aria-label={`View ${product.name} details`} className="absolute inset-0">
          {image ? (
            <img
              src={image}
              alt={product.image_alt_text || product.name}
              loading={imagePriority ? "eager" : "lazy"}
              fetchPriority={imagePriority ? "high" : "auto"}
              decoding="async"
              className="h-full w-full object-contain transition-[filter] duration-300 group-hover:brightness-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[#c7b5a2]">
              <Armchair size={54} strokeWidth={1.2} />
            </div>
          )}
        </Link>
        {discount > 0 && !inlineDiscount && (
          <span className="product-card-discount pointer-events-none absolute left-3 top-3 rounded-full bg-[#ab440d] px-3 py-1.5 text-[11px] font-bold tracking-wide text-white shadow-sm">
            {discount}% OFF
          </span>
        )}
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-label={isWishlisted ? `Remove ${product.name} from favorites` : `Add ${product.name} to favorites`}
          aria-pressed={isWishlisted}
          className={`absolute right-2 top-2 z-10 flex items-center justify-center rounded-full bg-white/95 shadow-sm transition hover:scale-105 ${compact ? "h-8 w-8" : "h-10 w-10"} ${isWishlisted ? "text-rose-600" : "text-[#634d3b] hover:text-rose-600"}`}
        >
          <Heart size={compact ? 16 : 18} fill={isWishlisted ? "currentColor" : "none"} />
        </button>
        {stock <= 0 && (
          <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-[#351d0e]/90 px-3 py-1 text-xs font-semibold text-white">
            Out of stock
          </span>
        )}
        {OfferBadgeIcon && stock > 0 && (
          <span className="offer-product-badge pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#351d0e]/85 px-2.5 py-1 text-[10px] font-bold text-white">
            <OfferBadgeIcon size={12} aria-hidden="true" />
            {offerBadge.label}
          </span>
        )}
      </div>

      <div className="product-card-content flex flex-1 flex-col p-4">
        <p className="product-card-category text-[11px] font-bold uppercase tracking-[0.08em] text-[#ab440d]">
          {isCombo ? "Furniture combo" : product.category || "Furniture"}
        </p>
        <h3 className="product-card-title mt-0.5 truncate whitespace-nowrap text-base font-bold leading-6 text-[#351d0e]" title={product.name}>
          <Link to={productPath} className="transition hover:text-[#ab440d]">
            {product.name}
          </Link>
        </h3>
        {isCombo && (
          <p className="mt-1 text-xs font-medium text-[#8b735e]">
            Includes {comboItemCount} {comboItemCount === 1 ? "product" : "products"}
          </p>
        )}
        <div className="product-card-rating mt-1 flex items-center gap-1.5 text-sm text-[#8b735e]">
          {featured || catalog ? (
            <span className={`${featured ? "featured-rating-stars" : "catalog-rating-stars"} inline-flex items-center`} aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
              {Array.from({ length: 5 }, (_, index) => (
                <Star
                  key={index}
                  size={15}
                  className={index < Math.round(rating) ? "fill-current" : ""}
                />
              ))}
            </span>
          ) : (
            <Star size={15} className="fill-[#ab440d] text-[#f1d2bf]" />
          )}
          <span className="font-semibold text-[#493522]">{rating.toFixed(1)}</span>
          <span className="text-xs">({Number(product.review_count) || 0} Reviews)</span>
        </div>

        <div className={`mt-auto ${compact ? "pt-1" : "pt-2"}`}>
          <div className={featured || catalog ? "product-card-price-row" : ""}>
            <p className="text-lg font-bold text-[#ab440d]">{formatPrice(price)}</p>
            {mrp > price && <p className="text-xs text-[#9a8979] line-through">{formatPrice(mrp)}</p>}
            {inlineDiscount && discount > 0 && (
              <span className="product-card-inline-discount">{discount}% OFF</span>
            )}
          </div>
          {offerFeatures.length > 0 && (
            <ul className="offer-product-features" aria-label="Product highlights">
              {offerFeatures.map(({ label, Icon }) => (
                <li key={`${label}-${Icon.displayName || Icon.name}`}>
                  <Icon size={16} aria-hidden="true" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="product-card-actions mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={async () => {
                if (stock <= 0) return;
                openBuyNowCheckout(navigate, {
                  product_id: productId,
                  quantity: 1,
                  variant_color: defaultVariantColor,
                  variant_size: defaultVariantSize,
                  name: product.name,
                  image,
                  price,
                  item_type: "product",
                  combo_items: [],
                }, user);
              }}
              disabled={stock <= 0}
              aria-label={featured || catalog ? `Buy ${product.name} now` : undefined}
              className={`product-card-buy-now inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#ab440d] px-2 text-xs font-bold text-white transition hover:bg-[#ab440d] disabled:cursor-not-allowed disabled:bg-[#c7b5a2] ${catalog ? "catalog-buy-now" : ""}`}
            >
              {featured ? <ShoppingCart size={16} /> : <ShoppingBag size={16} />}
              <span className={catalog ? "catalog-buy-label" : ""}>Buy Now</span>
            </button>
            {cartItem ? (
              <div className="inline-flex h-10 items-center justify-between overflow-hidden rounded-xl border-2 border-[#ab440d] bg-white text-[#351d0e]">
                <button type="button" onClick={() => updateCartQuantity(cartItem.id, Number(cartItem.quantity) - 1)} disabled={Number(cartItem.quantity) <= 1} aria-label={`Decrease ${product.name} quantity`} className="flex h-full w-8 items-center justify-center text-[#ab440d] disabled:opacity-40"><Minus size={14} /></button>
                <span aria-live="polite" className="text-xs font-bold">{cartItem.quantity}</span>
                <button type="button" onClick={() => updateCartQuantity(cartItem.id, Number(cartItem.quantity) + 1)} disabled={Number(cartItem.quantity) >= availableStock} aria-label={`Increase ${product.name} quantity`} className="flex h-full w-8 items-center justify-center text-[#ab440d] disabled:opacity-40"><Plus size={14} /></button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => addToCart(product, defaultVariant, defaultVariantSize)}
                disabled={stock <= 0}
                aria-label={featured || catalog ? `Add ${product.name} to cart` : undefined}
                className={`product-card-add-to-cart inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border-2 border-[#ab440d] bg-white px-2 text-xs font-bold text-[#351d0e] transition hover:bg-[#fff3e8] disabled:cursor-not-allowed disabled:border-[#c7b5a2] disabled:text-[#9a8979] ${catalog ? "catalog-add-to-cart" : ""}`}
              >
                <ShoppingCart size={16} className="text-[#ab440d]" />
                <span className={featured ? "featured-cart-label truncate" : catalog ? "catalog-cart-label truncate" : "truncate"}>Add to Cart</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductListCard({ product, imagePriority = false }) {
  const { cart, wishlist, addToCart, updateCartQuantity, toggleWishlist } = useContext(StoreContext);
  const productId = product.id ?? product.product_id;
  const productPath = getProductPath(product);
  const { variant: defaultVariant, size: defaultVariantSize } = getDefaultProductVariantSelection(product);
  const image = getProductImage(product, defaultVariant);
  const defaultVariantColor = getVariantIdentity(defaultVariant);
  const price = getProductVariantPrice(product, defaultVariant);
  const mrp = getProductVariantMrp(product, defaultVariant);
  const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const rating = Number(product.rating) || 0;
  const stock = Number(product.total_stock) || 0;
  const availableStock = getProductStock(product, defaultVariant, defaultVariantSize);
  const isWishlisted = wishlist.some((item) =>
    String(item.product_id ?? item.productId ?? item.id) === String(productId),
  );
  const cartItem = cart.find((item) =>
    String(item.product_id ?? item.productId ?? item.id) === String(productId) &&
    String(item.colorName || item.variant_color || "Default").trim().toLowerCase() === defaultVariantColor.trim().toLowerCase() &&
    String(item.size || item.variant_size || "Free Size").trim().toLowerCase() === defaultVariantSize.trim().toLowerCase(),
  );

  return (
    <article className="group flex h-[112px] overflow-hidden rounded-xl border border-[#eee4d8] bg-white shadow-[0_3px_12px_rgba(53,29,14,0.05)] transition hover:border-[#e6c6a9] hover:shadow-[0_8px_20px_rgba(53,29,14,0.1)]">
      <div className="relative w-[38%] shrink-0 overflow-hidden bg-[#f7f1e9]">
        <Link to={productPath} aria-label={`View ${product.name} details`} className="block h-full w-full">
          {image ? (
            <img
              src={image}
              alt={product.image_alt_text || product.name}
              loading={imagePriority ? "eager" : "lazy"}
              fetchPriority={imagePriority ? "high" : "auto"}
              decoding="async"
              className="h-full w-full object-contain transition duration-300"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[#c7b5a2]">
              <Armchair size={34} strokeWidth={1.2} />
            </div>
          )}
        </Link>
        {stock <= 0 && (
          <span className="absolute bottom-1 left-1 rounded-full bg-[#351d0e]/90 px-1.5 py-0.5 text-[8px] font-semibold text-white">
            Out of stock
          </span>
        )}
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            toggleWishlist(product);
          }}
          aria-label={isWishlisted ? `Remove ${product.name} from favorites` : `Add ${product.name} to favorites`}
          aria-pressed={isWishlisted}
          className={`absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/95 shadow-sm transition hover:scale-105 ${isWishlisted ? "text-rose-600" : "text-[#634d3b] hover:text-rose-600"}`}
        >
          <Heart size={13} fill={isWishlisted ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-2 py-1 sm:px-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          {discount > 0 && (
            <span className="shrink-0 rounded-full bg-[#fff0e2] px-1.5 py-px text-[8px] font-bold leading-3 text-[#ab440d]">
              {discount}% OFF
            </span>
          )}
        </div>
        <Link to={productPath} className="line-clamp-1 text-[10px] font-bold leading-3 text-[#251c15] hover:text-[#ab440d] sm:text-[11px]">
          {product.name}
        </Link>
        <p className="truncate text-[9px] leading-3 text-[#73604f]">
          <span className="font-semibold text-[#ab440d]">{product.category || "Furniture"}</span>
          <span className="mx-1">|</span>
          {defaultVariant?.material || product.material_type || product.material || "Furniture"}
        </p>
        <div className="flex items-center gap-1 text-[9px] leading-3">
          <span className="inline-flex text-[#f1d2bf]" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
            {Array.from({ length: 5 }, (_, index) => (
              <Star key={index} size={9} className={index < Math.round(rating) ? "fill-current" : "text-[#d7cabe]"} />
            ))}
          </span>
          <span className="text-[#75685d]">{rating.toFixed(1)}</span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-1">
          <div className="flex min-w-0 items-baseline gap-1.5">
            <span className="whitespace-nowrap text-[11px] font-extrabold text-[#251c15]">{formatPrice(price)}</span>
            {mrp > price && <span className="whitespace-nowrap text-[9px] text-[#96897e] line-through">{formatPrice(mrp)}</span>}
          </div>
          {cartItem ? (
            <div className="inline-flex h-6 shrink-0 items-center overflow-hidden rounded-md border border-[#ab440d]/30 bg-white">
              <button
                type="button"
                onClick={() => updateCartQuantity(cartItem.id, Number(cartItem.quantity) - 1)}
                disabled={Number(cartItem.quantity) <= 1}
                aria-label={`Decrease ${product.name} quantity`}
                className="flex h-full w-6 items-center justify-center text-[#ab440d] disabled:opacity-40"
              >
                <Minus size={12} />
              </button>
              <span aria-live="polite" className="min-w-4 text-center text-[9px] font-semibold">{cartItem.quantity}</span>
              <button
                type="button"
                onClick={() => updateCartQuantity(cartItem.id, Number(cartItem.quantity) + 1)}
                disabled={Number(cartItem.quantity) >= availableStock}
                aria-label={`Increase ${product.name} quantity`}
                className="flex h-full w-6 items-center justify-center text-[#ab440d] disabled:opacity-40"
              >
                <Plus size={12} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(product, defaultVariant, defaultVariantSize)}
              disabled={stock <= 0}
              aria-label={`Add ${product.name} to cart`}
              className="inline-flex h-6 shrink-0 items-center justify-center gap-1 rounded-md bg-[#ab440d] px-1.5 text-[8px] font-bold text-white transition hover:bg-[#ab440d] disabled:cursor-not-allowed disabled:bg-[#c7b5a2] sm:px-2"
            >
              <ShoppingBag size={11} />
              <span>Add to Cart</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductTableRow({ product }) {
  const { cart, wishlist, addToCart, updateCartQuantity, toggleWishlist } = useContext(StoreContext);
  const productId = product.id ?? product.product_id;
  const productPath = getProductPath(product);
  const { variant: defaultVariant, size: defaultVariantSize } = getDefaultProductVariantSelection(product);
  const image = getProductImage(product, defaultVariant);
  const defaultVariantColor = getVariantIdentity(defaultVariant);
  const price = getProductVariantPrice(product, defaultVariant);
  const mrp = getProductVariantMrp(product, defaultVariant);
  const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const rating = Number(product.rating) || 0;
  const stock = Number(product.total_stock) || 0;
  const availableStock = getProductStock(product, defaultVariant, defaultVariantSize);
  const isWishlisted = wishlist.some((item) =>
    String(item.product_id ?? item.productId ?? item.id) === String(productId),
  );
  const cartItem = cart.find((item) =>
    String(item.product_id ?? item.productId ?? item.id) === String(productId) &&
    String(item.colorName || item.variant_color || "Default").trim().toLowerCase() === defaultVariantColor.trim().toLowerCase() &&
    String(item.size || item.variant_size || "Free Size").trim().toLowerCase() === defaultVariantSize.trim().toLowerCase(),
  );
  const material = defaultVariant?.material || product.material_type || product.material || "—";

  return (
    <tr className="border-t border-[#eee4d8] transition-colors hover:bg-[#fffaf4]">
      <td className="px-3 py-2.5">
        <div className="flex min-w-[230px] items-center gap-3">
          <Link
            to={productPath}
            aria-label={`View ${product.name} details`}
            className="flex h-14 w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#f7f1e9]"
          >
            {image ? (
              <img src={image} alt={product.image_alt_text || product.name} loading="lazy" className="h-full w-full object-contain" />
            ) : (
              <Armchair size={28} className="text-[#c7b5a2]" strokeWidth={1.2} />
            )}
          </Link>
          <div className="min-w-0">
            <Link to={productPath} className="line-clamp-2 text-xs font-semibold leading-4 text-[#351d0e] hover:text-[#ab440d]">
              {product.name}
            </Link>
            <p className="mt-0.5 text-[10px] text-[#8b7b6d]">
              SKU: {product.product_code || `QF-${String(productId).padStart(4, "0")}`}
            </p>
          </div>
        </div>
      </td>
      <td className="px-3 py-2.5 text-center">
        <span className="inline-flex whitespace-nowrap rounded-full bg-[#fff0e2] px-2.5 py-1 text-[10px] font-semibold text-[#ab440d]">
          {product.category || "Furniture"}
        </span>
      </td>
      <td className="px-3 py-2.5">
        <span className="whitespace-nowrap text-xs text-[#493b30]">{material}</span>
      </td>
      <td className="px-3 py-2.5">
        <div className="flex items-center justify-center gap-1 whitespace-nowrap" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
          <span className="inline-flex text-[#f1d2bf]" aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => (
              <Star key={index} size={12} className={index < Math.round(rating) ? "fill-current" : "text-[#d7cabe]"} />
            ))}
          </span>
          <span className="text-[10px] text-[#594b3d]">{rating.toFixed(1)}</span>
        </div>
      </td>
      <td className="px-3 py-2.5 text-center">
        <p className="whitespace-nowrap text-xs font-bold text-[#251c15]">{formatPrice(price)}</p>
        {mrp > price && <p className="whitespace-nowrap text-[10px] text-[#96897e] line-through">{formatPrice(mrp)}</p>}
      </td>
      <td className="px-3 py-2.5 text-center">
        {discount > 0 ? (
          <span className="inline-flex whitespace-nowrap rounded-full bg-[#fff0e2] px-2.5 py-1 text-[10px] font-bold text-[#ab440d]">
            {discount}% OFF
          </span>
        ) : <span className="text-xs text-[#8b7b6d]">—</span>}
      </td>
      <td className="px-3 py-2.5">
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-label={isWishlisted ? `Remove ${product.name} from favorites` : `Add ${product.name} to favorites`}
            aria-pressed={isWishlisted}
            className={`flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-[#fff0e2] ${isWishlisted ? "text-rose-600" : "text-[#ab440d] hover:text-rose-600"}`}
          >
            <Heart size={17} fill={isWishlisted ? "currentColor" : "none"} />
          </button>
          {cartItem ? (
            <div className="inline-flex h-8 items-center overflow-hidden rounded-md border border-[#ab440d]/30 bg-white">
              <button
                type="button"
                onClick={() => updateCartQuantity(cartItem.id, Number(cartItem.quantity) - 1)}
                disabled={Number(cartItem.quantity) <= 1}
                aria-label={`Decrease ${product.name} quantity`}
                className="flex h-full w-7 items-center justify-center text-[#ab440d] disabled:opacity-40"
              >
                <Minus size={13} />
              </button>
              <span aria-live="polite" className="min-w-5 text-center text-xs font-semibold">{cartItem.quantity}</span>
              <button
                type="button"
                onClick={() => updateCartQuantity(cartItem.id, Number(cartItem.quantity) + 1)}
                disabled={Number(cartItem.quantity) >= availableStock}
                aria-label={`Increase ${product.name} quantity`}
                className="flex h-full w-7 items-center justify-center text-[#ab440d] disabled:opacity-40"
              >
                <Plus size={13} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(product, defaultVariant, defaultVariantSize)}
              disabled={stock <= 0}
              aria-label={`Add ${product.name} to cart`}
              className="flex h-8 w-8 items-center justify-center rounded-md bg-[#ab440d] text-white transition hover:bg-[#ab440d] disabled:cursor-not-allowed disabled:bg-[#c7b5a2]"
            >
              <ShoppingCart size={16} />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
