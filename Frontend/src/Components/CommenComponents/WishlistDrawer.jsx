import React, { useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { FiHeart, FiMinus, FiPlus, FiShoppingCart, FiX, FiTrash2 } from "react-icons/fi";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import { resolveMediaUrl } from "../../utils/media";
import RemoveItemConfirmModal from "./RemoveItemConfirmModal";
import "./CartDrawer.css";
import "./WishlistDrawer.css";

const formatPrice = (value) => new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
}).format(Number(value) || 0);

const WishlistDrawer = ({ isOpen, onClose }) => {
  const { wishlist, loadingWishlist, toggleWishlist, addToCart, addComboToCart } = useContext(StoreContext);
  const navigate = useNavigate();
  const [quantities, setQuantities] = useState({});
  const [itemPendingRemoval, setItemPendingRemoval] = useState(null);
  const getFavoriteKey = (item) => item.item_type === "combo"
    ? `combo-${item.combo_id}`
    : `product-${item.product_id ?? item.id}`;
  const totalItems = wishlist.reduce(
    (total, item) => total + Number(quantities[getFavoriteKey(item)] || 1),
    0,
  );
  const totalAmount = wishlist.reduce(
    (total, item) => total + Number(item.price || 0) * Number(quantities[getFavoriteKey(item)] || 1),
    0,
  );

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (itemPendingRemoval) setItemPendingRemoval(null);
        else onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, itemPendingRemoval]);

  const closeDrawer = () => {
    setItemPendingRemoval(null);
    onClose();
  };

  const goTo = (path) => {
    closeDrawer();
    navigate(path);
  };

  const openItemDetails = (item) => {
    if (item.item_type === "combo" || item.combo_id) {
      const comboId = item.combo_id ?? item.id;
      if (comboId) goTo(`/combo/${comboId}`);
      return;
    }
    const productId = item.product_id ?? item.productId ?? item.id;
    if (productId) goTo(`/products/${productId}`);
  };

  const handleAddToCart = async (item) => {
    const quantity = quantities[getFavoriteKey(item)] || 1;
    if (item.item_type === "combo") {
      await addComboToCart(item, quantity);
      return;
    }
    const matchingVariant = item.variants?.find(
      (variant) => variant.color === item.colorName || variant.colorName === item.colorName,
    ) || item.variants?.[0] || null;
    await addToCart(item, matchingVariant, item.size, quantity);
  };

  const handleAddAllToCart = async () => {
    for (const item of wishlist) {
      await handleAddToCart(item);
    }
  };

  const updateQuantity = (itemId, amount) => {
    setQuantities((current) => ({
      ...current,
      [itemId]: Math.max(1, (current[itemId] || 1) + amount),
    }));
  };

  return createPortal(
    <>
      <div
        className={`wishlist-drawer-backdrop fixed inset-0 z-[60] overflow-hidden transition-opacity duration-300 ${isOpen ? "visible opacity-100" : "invisible opacity-0"}`}
        aria-hidden={!isOpen}
        inert={!isOpen}
      >
        <button
          type="button"
          aria-label="Close favorites"
          onClick={closeDrawer}
          className="drawer-backdrop-hitarea absolute inset-0 h-full w-full cursor-default"
        />

        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Favorites"
          className={`cart-drawer-panel absolute right-0 top-0 flex h-full w-full max-w-md flex-col shadow-2xl transition-transform duration-300 ease-out ${isOpen ? "translate-x-0" : "translate-x-full"}`}
        >
        <div className="cart-drawer-header flex items-center justify-between px-5 py-4 text-white">
          <div className="flex items-center gap-3">
              <span className="cart-drawer-header-icon"><FiHeart size={22} /></span>
            <div>
                <h2 className="text-lg font-bold text-white">Your Favorites</h2>
                <p className="text-xs text-white/80">{totalItems} {totalItems === 1 ? "Item" : "Items"} · ₹{formatPrice(totalAmount)}</p>
            </div>
          </div>
          <button type="button" onClick={closeDrawer} aria-label="Close favorites" className="drawer-close-button rounded-full p-2 text-white transition">
            <FiX size={22} />
          </button>
        </div>

        <div className="cart-drawer-body flex-1 overflow-y-auto px-5 py-4">
          {loadingWishlist ? (
          <p role="status" className="py-12 text-center text-sm text-gray-500">Loading your favorites...</p>
          ) : wishlist.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="cart-empty-icon"><FiHeart size={28} /></span>
              <h3 className="text-lg font-semibold text-gray-700">No favorites yet</h3>
            <p className="mt-2 text-sm text-gray-500">Save the furniture you love and find it here anytime.</p>
              <button type="button" onClick={() => goTo("/shop")} className="cart-primary-button mt-6 rounded-lg px-5 py-3 text-sm font-semibold text-white transition">
                Continue Shopping
              </button>
            </div>
          ) : (
          <div className="cart-item-list space-y-4">
              {wishlist.map((item) => (
                <div key={getFavoriteKey(item)} className="cart-item-card flex gap-3 rounded-lg border p-3">
                  <button
                    type="button"
                    onClick={() => openItemDetails(item)}
                    aria-label={`View ${item.name || "item"} details`}
                      className="cart-item-image-button shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <img
                      src={resolveMediaUrl(item.image) || "https://ui-avatars.com/api/?name=Product&background=f3f4f6&color=240046"}
                      alt={item.name || "Product"}
                        className="cart-item-image h-20 w-16 rounded-lg object-cover"
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openItemDetails(item)}
                        className="cart-item-name min-w-0 truncate text-left text-sm font-semibold text-gray-800 transition"
                      >
                        {item.name || "Product"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setItemPendingRemoval(item)}
                        aria-label={`Remove ${item.name || "item"}`}
                        className="cart-item-remove shrink-0 rounded p-1 text-gray-400 transition"
                      >
                        <FiTrash2 size={16} />
                      </button>
                    </div>
                    <p className="cart-item-price mt-1 text-sm font-semibold">₹{formatPrice(item.price)}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                      {item.colorName && (
                        <span className="flex items-center gap-1.5">
                          <span
                            className="h-3 w-3 rounded-full border border-gray-300"
                            style={{ backgroundColor: item.colorHex || "#d1d5db" }}
                          />
                          Color: {item.colorName}
                        </span>
                      )}
                      {item.size && <span>Size: {item.size}</span>}
                    </div>
                    <div className="mt-2 flex w-full items-center justify-between gap-2">
                      <div className="cart-quantity-control flex items-center overflow-hidden rounded-lg border">
                        <button
                          type="button"
                          onClick={() => updateQuantity(getFavoriteKey(item), -1)}
                          disabled={(quantities[getFavoriteKey(item)] || 1) <= 1}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-gray-600 transition disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <FiMinus size={14} />
                        </button>
                        <span className="min-w-7 text-center text-sm font-semibold text-gray-700">{quantities[getFavoriteKey(item)] || 1}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(getFavoriteKey(item), 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-gray-600 transition"
                        >
                          <FiPlus size={14} />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-gray-800">₹{formatPrice(Number(item.price || 0) * Number(quantities[getFavoriteKey(item)] || 1))}</span>
                      <button
                        type="button"
                        onClick={() => handleAddToCart(item)}
                        title="Add to Cart"
                        aria-label={`Add ${item.name || "item"} to cart`}
                        className="cart-primary-button min-h-8 rounded-lg px-2.5 py-1 text-xs font-semibold text-white transition"
                      >
                        <FiShoppingCart size={15} />
                        <span>Add to Cart</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {wishlist.length > 0 && !loadingWishlist && (
          <div className="cart-drawer-footer border-t px-5 py-4">
            <div className="cart-summary-row mb-2 flex justify-between text-sm text-gray-600">
              <span>Item Total ({totalItems})</span>
              <span>₹{formatPrice(totalAmount)}</span>
            </div>
            <div className="cart-summary-total mb-4 flex justify-between text-lg font-bold">
              <span>Total Amount</span>
              <span>₹{formatPrice(totalAmount)}</span>
            </div>
            <button type="button" onClick={handleAddAllToCart} className="cart-primary-button w-full rounded-lg py-3 text-sm font-semibold text-white transition">
              <FiShoppingCart size={17} /> Add All to Cart
            </button>
            <button type="button" onClick={() => goTo("/shop")} className="cart-secondary-button mt-2 w-full rounded-lg border py-3 text-sm font-semibold transition">
              Continue Shopping
            </button>
          </div>
        )}
        </aside>
      </div>
      {isOpen && itemPendingRemoval && (
        <RemoveItemConfirmModal
          itemName={itemPendingRemoval.name || "this item"}
          collection="wishlist"
          onCancel={() => setItemPendingRemoval(null)}
          onConfirm={() => {
            toggleWishlist(itemPendingRemoval);
            setItemPendingRemoval(null);
          }}
        />
      )}
    </>,
    document.body,
  );
};

export default WishlistDrawer;