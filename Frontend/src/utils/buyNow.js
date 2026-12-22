import { toast } from "react-hot-toast";

export const BUY_NOW_STORAGE_KEY = "qf_buy_now_item";

export function openBuyNowCheckout(navigate, item, user) {
  if (!user?.user_id) {
    toast.error("Please login to continue with your purchase");
    navigate("/login");
    return false;
  }

  if (!item || typeof item !== "object" || Array.isArray(item)) return false;

  const quantity = Number(item.quantity);
  if (!Number.isSafeInteger(quantity) || quantity < 1) return false;

  const buyNowItem = {
    ...item,
    quantity,
  };

  sessionStorage.setItem(BUY_NOW_STORAGE_KEY, JSON.stringify(buyNowItem));
  navigate("/checkout", { state: { buyNowItem } });
  return true;
}
