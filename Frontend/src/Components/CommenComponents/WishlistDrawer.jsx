import React, { useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { FiHeart, FiShoppingCart, FiX, FiTrash2 } from "react-icons/fi";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import { resolveMediaUrl } from "../../utils/media";
import RemoveItemConfirmModal from "./RemoveItemConfirmModal";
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
          className={`wishlist-drawer-panel absolute right-0 top-0 flex h-full w-full max-w-md flex-col shadow-2xl transition-transform duration-300 ease-out ${isOpen ? "translate-x-0" : "translate-x-full"}`}
        >
        <div className="wishlist-drawer-header flex items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
          <span className="wishlist-drawer-header-icon"><FiHeart size={22} /></span>
            <div>
            <h2 className="text-lg font-bold">Your Favorites</h2>
            <p className="text-xs">{wishlist.length} {wishlist.length === 1 ? "Item" : "Items"}</p>
            </div>
          </div>
          <button type="button" onClick={closeDrawer} aria-label="Close favorites" className="wishlist-close-button rounded-full p-2 transition">
            <FiX size={22} />
          </button>
        </div>

        <div className="wishlist-drawer-body flex-1 overflow-y-auto px-5 py-4">
          {loadingWishlist ? (
          <p role="status" className="py-12 text-center text-sm text-gray-500">Loading your favorites...</p>
          ) : wishlist.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
            <span className="wishlist-empty-icon"><FiHeart size={28} /></span>
              <h3 className="text-lg font-semibold text-gray-700">No favorites yet</h3>
            <p className="mt-2 text-sm text-gray-500">Save the furniture you love and find it here anytime.</p>
            <button type="button" onClick={() => goTo("/shop")} className="wishlist-primary-button mt-6 rounded-lg px-5 py-3 text-sm font-semibold text-white transition">
                Continue Shopping
              </button>
            </div>
          ) : (
          <div className="wishlist-item-list space-y-4">
              {wishlist.map((item) => (
              <div key={getFavoriteKey(item)} className="wishlist-item-card flex gap-3 rounded-lg border p-3">
                  <button
                    type="button"
                    onClick={() => openItemDetails(item)}
                    aria-label={`View ${item.name || "item"} details`}
                    className="wishlist-item-image-button shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <img
                      src={resolveMediaUrl(item.image) || "https://ui-avatars.com/api/?name=Product&background=f3f4f6&color=240046"}
                      alt={item.name || "Product"}
                      className="wishlist-item-image h-20 w-16 rounded-lg object-cover"
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openItemDetails(item)}
                        className="wishlist-item-name min-w-0 truncate text-left text-sm font-semibold text-gray-800 transition"
                      >
                        {item.name || "Product"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setItemPendingRemoval(item)}
                        aria-label={`Remove ${item.name || "item"}`}
                        className="wishlist-item-remove shrink-0 rounded p-1 text-gray-400 transition"
                      >
                        <FiTrash2 size={16} />
                      </button>
                    </div>
                    <p className="wishlist-item-price mt-1 text-sm font-semibold">₹{formatPrice(item.price)}</p>
                    <div className="mt-1 flex flex-wrap gap-2 text-xs text-gray-500">
                      {item.colorName && <span>Color: {item.colorName}</span>}
                      {item.size && <span>Size: {item.size}</span>}
                    </div>
                    <div className="mt-2 flex w-full items-center justify-between gap-2">
                      <div className="wishlist-quantity-control flex h-8 w-24 items-center overflow-hidden rounded-lg border">
                        <button
                          type="button"
                          onClick={() => updateQuantity(getFavoriteKey(item), -1)}
                          disabled={(quantities[getFavoriteKey(item)] || 1) <= 1}
                          aria-label="Decrease quantity"
                          className="flex h-full flex-1 items-center justify-center text-gray-600 transition disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-xs font-semibold text-gray-700">{quantities[getFavoriteKey(item)] || 1}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(getFavoriteKey(item), 1)}
                          aria-label="Increase quantity"
                          className="flex h-full flex-1 items-center justify-center text-gray-600 transition"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddToCart(item)}
                        title="Add to Cart"
                        aria-label={`Add ${item.name || "item"} to cart`}
                        className="wishlist-add-button ml-auto rounded-lg p-2 text-white transition"
                      >
                        <FiShoppingCart size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {wishlist.length > 0 && !loadingWishlist && (
          <div className="wishlist-drawer-footer space-y-2 border-t px-5 py-4">
            <button type="button" onClick={handleAddAllToCart} className="wishlist-primary-button w-full rounded-lg py-3 text-sm font-semibold text-white transition">
              <FiShoppingCart size={17} /> Add All to Cart
            </button>
            <button type="button" onClick={() => goTo("/shop")} className="wishlist-secondary-button w-full rounded-lg border py-3 text-sm font-semibold transition">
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