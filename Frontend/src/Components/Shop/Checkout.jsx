import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Check,
  CreditCard,
  Headphones,
  Info,
  LoaderCircle,
  LocateFixed,
  LockKeyhole,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../api";
import { AuthContext } from "../../PrivateRouter/AuthContext";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import PageContainer from "../CommenComponents/PageContainer";
import { INDIAN_STATES, INDIAN_UNION_TERRITORIES } from "../../utils/indianStates";
import { BUY_NOW_STORAGE_KEY } from "../../utils/buyNow";

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";
const checkoutAmountFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
let razorpayScriptPromise;
const STATE_OPTIONS = [
  ...INDIAN_STATES.map((state) => ({ value: state, label: state, group: "States" })),
  ...INDIAN_UNION_TERRITORIES.map((state) => ({ value: state, label: state, group: "Union territories" })),
];

function StateCombobox({ value, onChange, disabled, required, labelId }) {
  return (
    <div className="relative mt-1.5">
      <input type="hidden" name="state" value={value} />
      <select
        name="state-select"
        aria-labelledby={labelId}
        aria-required={required || undefined}
        aria-invalid={required && !value ? "true" : undefined}
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm font-medium outline-none transition focus:ring-2 focus:ring-[#ab440d]/10 ${
          value ? "text-[#351d0e]" : "text-[#8b735e]"
        } ${disabled ? "cursor-not-allowed opacity-60" : ""} border-[#e5d8ca] hover:border-[#ab440d]/60 focus:border-[#ab440d]`}
      >
        <option value="">Select state / UT</option>
        <optgroup label="States">
          {STATE_OPTIONS.filter((option) => option.group === "States").map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </optgroup>
        <optgroup label="Union territories">
          {STATE_OPTIONS.filter((option) => option.group === "Union territories").map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </optgroup>
      </select>
    </div>
  );
}

function formatCheckoutAmount(value) {
  const amount = Number(value || 0);
  return `₹${checkoutAmountFormatter.format(Number.isFinite(amount) ? amount : 0)}`;
}

function getDistanceInKilometres(originLatitude, originLongitude, latitude, longitude) {
  const radians = (degrees) => degrees * Math.PI / 180;
  const latitudeDelta = radians(latitude - originLatitude);
  const longitudeDelta = radians(longitude - originLongitude);
  const a = Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(originLatitude)) * Math.cos(radians(latitude)) *
    Math.sin(longitudeDelta / 2) ** 2;
  const distance = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round((distance + Number.EPSILON) * 100) / 100;
}

function roundCheckoutAmount(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

async function geocodeDeliveryAddress(query, signal) {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&q=${encodeURIComponent(query)}`,
    { headers: { "Accept-Language": "en" }, signal },
  );
  if (!response.ok) {
    throw new Error("Address lookup failed. Please check the address and try again.");
  }

  const results = await response.json();
  const latitude = Number(results?.[0]?.lat);
  const longitude = Number(results?.[0]?.lon);
  if (
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("Could not locate that address. Check the details or use your current location.");
  }
  return { latitude, longitude };
}

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(true);
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = RAZORPAY_SCRIPT_URL;
      script.onload = () => resolve(true);
      script.onerror = () => {
        razorpayScriptPromise = null;
        resolve(false);
      };
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

const Checkout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { cart, loadingCart, clearCart } = useContext(StoreContext);
  const [buyNowItem, setBuyNowItem] = useState(() => {
    if (location.state?.buyNowItem) return location.state.buyNowItem;
    try {
      const stored = sessionStorage.getItem(BUY_NOW_STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [calculatingDelivery, setCalculatingDelivery] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [addressSearch, setAddressSearch] = useState("");
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressLocating, setAddressLocating] = useState(false);
  const [addressFormError, setAddressFormError] = useState("");
  const addressModalRef = useRef(null);
  const [addressDraft, setAddressDraft] = useState({
    label: "Home",
    customer_name: user?.name || user?.username || "",
    customer_phone: user?.phone || "",
    street_address: "",
    city: "",
    district: "",
    state: "",
    country: "India",
    zip_code: "",
    is_default: false,
  });
  const [taxSettings, setTaxSettings] = useState(null);
  const [taxSettingsLoading, setTaxSettingsLoading] = useState(true);
  const [taxSettingsError, setTaxSettingsError] = useState("");
  const [taxSettingsLoadKey, setTaxSettingsLoadKey] = useState(0);
  const [deliverySettings, setDeliverySettings] = useState(null);
  const [deliverySettingsLoading, setDeliverySettingsLoading] = useState(true);
  const [deliverySettingsError, setDeliverySettingsError] = useState("");
  const [deliverySettingsLoadKey, setDeliverySettingsLoadKey] = useState(0);
  const [deliveryCoordinates, setDeliveryCoordinates] = useState(null);
  const [deliveryLocationError, setDeliveryLocationError] = useState("");
  const deliveryLookupRef = useRef({ sequence: 0, controller: null });
  const [expressDelivery, setExpressDelivery] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [form, setForm] = useState({
    customer_name: user?.name || user?.username || "",
    customer_email: user?.email || "",
    customer_phone: user?.phone || "",
    fulfillment_type: "Delivery",
    street_address: "",
    city: "",
    district: "",
    state: "",
    country: "India",
    zip_code: "",
    payment_method: "Razorpay",
  });

  useEffect(() => {
    if (buyNowItem) {
      sessionStorage.setItem(BUY_NOW_STORAGE_KEY, JSON.stringify(buyNowItem));
    } else {
      sessionStorage.removeItem(BUY_NOW_STORAGE_KEY);
    }
  }, [buyNowItem]);

  useEffect(() => {
    if (!addressModalOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    addressModalRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [addressModalOpen]);

  useEffect(() => {
    if (!addressModalOpen || addressSaving) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setAddressModalOpen(false);
        setIsAddingAddress(false);
        setAddressFormError("");
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [addressModalOpen, addressSaving]);

  useEffect(() => {
    if (location.state?.buyNowItem) {
      setBuyNowItem(location.state.buyNowItem);
    }
    if (location.state?.cartCheckout) {
      setBuyNowItem(null);
    }
  }, [location.state]);

  const checkoutItems = useMemo(
    () => buyNowItem ? [buyNowItem] : cart,
    [buyNowItem, cart],
  );
  const checkoutItemsSignature = JSON.stringify(checkoutItems.map((item) => [
    item.id,
    item.product_id,
    item.combo_id,
    item.quantity,
    item.price,
    item.colorName || item.variant_color || "",
    item.size || item.variant_size || "",
  ]));

  useEffect(() => {
    let active = true;
    api.get("/settings/gst/public").then(({ data }) => {
      const gstRate = Number(data?.gst_rate);
      if (typeof data?.gst_enabled !== "boolean" || !Number.isFinite(gstRate) || gstRate < 0 || gstRate > 100 ||
          !["Tax Exclusive", "Tax Inclusive"].includes(data?.tax_mode)) {
        throw new Error("The GST settings response was invalid.");
      }
      if (active) {
        setTaxSettings({
          gst_enabled: data.gst_enabled,
          gst_rate: gstRate,
          tax_mode: data.tax_mode,
        });
        setTaxSettingsError("");
      }
    }).catch((error) => {
      if (active) {
        setTaxSettings(null);
        setTaxSettingsError(error.response?.data?.message || error.message || "Unable to load current GST settings.");
      }
    }).finally(() => {
      if (active) setTaxSettingsLoading(false);
    });
    return () => { active = false; };
  }, [taxSettingsLoadKey]);

  useEffect(() => {
    let active = true;
    api.get("/settings/delivery/public").then(({ data }) => {
      const numericFields = [
        data?.base_delivery_charge,
        data?.free_delivery_minimum,
        data?.free_delivery_distance_km,
        data?.per_km_charge,
        data?.max_delivery_distance,
        data?.express_charge,
      ].map(Number);
      if (
        numericFields.some((value) => !Number.isFinite(value) || value < 0) ||
        typeof data?.express_delivery !== "boolean" ||
        typeof data?.estimated_delivery !== "string" ||
        !["Local", "City", "Custom radius"].includes(data?.delivery_area)
      ) {
        throw new Error("The delivery settings response was invalid.");
      }
      const storeLatitude = data.store_latitude == null ? null : Number(data.store_latitude);
      const storeLongitude = data.store_longitude == null ? null : Number(data.store_longitude);
      if (
        (storeLatitude != null && (!Number.isFinite(storeLatitude) || storeLatitude < -90 || storeLatitude > 90)) ||
        (storeLongitude != null && (!Number.isFinite(storeLongitude) || storeLongitude < -180 || storeLongitude > 180)) ||
        ((storeLatitude == null) !== (storeLongitude == null))
      ) {
        throw new Error("The saved store coordinates were invalid.");
      }
      if (active) {
        setDeliverySettings({
          base_delivery_charge: numericFields[0],
          free_delivery_minimum: numericFields[1],
          free_delivery_distance_km: numericFields[2],
          per_km_charge: numericFields[3],
          max_delivery_distance: numericFields[4],
          express_delivery: data.express_delivery,
          express_charge: numericFields[5],
          delivery_area: data.delivery_area,
          estimated_delivery: data.estimated_delivery,
          store_latitude: storeLatitude,
          store_longitude: storeLongitude,
        });
        setDeliverySettingsError("");
      }
    }).catch((error) => {
      if (active) {
        setDeliverySettings(null);
        setDeliverySettingsError(error.response?.data?.message || error.message || "Unable to load current delivery settings.");
      }
    }).finally(() => {
      if (active) setDeliverySettingsLoading(false);
    });
    return () => { active = false; };
  }, [deliverySettingsLoadKey]);

  useEffect(() => {
    let active = true;
    const loadSavedAddresses = async () => {
      setIsLoadingAddresses(true);
      try {
        const [savedResponse, ordersResponse] = await Promise.all([
          api.get("/users/me/addresses"),
          api.get("/orders/mine"),
        ]);
        if (!Array.isArray(savedResponse.data) || !Array.isArray(ordersResponse.data)) {
          throw new Error("The server returned invalid saved addresses or orders.");
        }

        const uniqueAddresses = new Map();
        savedResponse.data.forEach((address) => {
          const savedAddress = {
            ...address,
            customer_email: "",
            country: address.country || "India",
          };
          const signature = [
            savedAddress.street_address,
            savedAddress.city,
            savedAddress.district,
            savedAddress.state,
            savedAddress.country,
            savedAddress.zip_code,
          ].map((value) => String(value || "").trim().toLowerCase().replace(/\s+/g, " ")).join("|");
          if (savedAddress.street_address && !uniqueAddresses.has(signature)) {
            uniqueAddresses.set(signature, savedAddress);
          }
        });
        ordersResponse.data.forEach((order) => {
          const address = order.shipping_address || order;
          const savedAddress = {
            id: order.order_id || order.id || "",
            customer_name: address.customer_name || order.customer_name || "",
            customer_email: address.customer_email || order.customer_email || "",
            customer_phone: address.customer_phone || order.customer_phone || "",
            street_address: address.street_address || address.address || "",
            city: address.city || "",
            district: address.district || "",
            state: address.state || "",
            country: address.country || "India",
            zip_code: address.zip_code || "",
          };
          const signature = [
            savedAddress.street_address,
            savedAddress.city,
            savedAddress.district,
            savedAddress.state,
            savedAddress.country,
            savedAddress.zip_code,
          ].map((value) => String(value || "").trim().toLowerCase().replace(/\s+/g, " ")).join("|");
          if (savedAddress.street_address && !uniqueAddresses.has(signature)) {
            if (!savedAddress.id) savedAddress.id = signature;
            uniqueAddresses.set(signature, savedAddress);
          }
        });

        if (active) setSavedAddresses([...uniqueAddresses.values()]);
      } catch (error) {
        if (active) {
          console.error("Could not load saved delivery addresses:", error);
          toast.error(error.response?.data?.message || "Could not load saved delivery addresses.");
        }
      } finally {
        if (active) setIsLoadingAddresses(false);
      }
    };

    if (user?.user_id) loadSavedAddresses();
    return () => {
      active = false;
    };
  }, [user?.user_id]);

  const filteredAddresses = useMemo(() => {
    const query = addressSearch.trim().toLowerCase();
    if (!query) return [];
    return savedAddresses.filter((address) =>
      [
        address.customer_name,
        address.customer_email,
        address.customer_phone,
        address.street_address,
        address.city,
        address.district,
        address.state,
        address.country,
        address.zip_code,
      ].some((value) => String(value || "").toLowerCase().includes(query)),
    );
  }, [addressSearch, savedAddresses]);

  const subtotal = checkoutItems.reduce((total, item) => {
    const lineTotal = Math.round(
      (Number(item.price || 0) * Number(item.quantity || 0) + Number.EPSILON) * 100,
    ) / 100;
    return Math.round((total + lineTotal + Number.EPSILON) * 100) / 100;
  }, 0);
  const hasComboItems = checkoutItems.some((item) => item.item_type === "combo" || item.combo_id != null);
  const hasProductItems = checkoutItems.some((item) => item.item_type !== "combo" && item.combo_id == null);
  const orderComposition = hasComboItems && hasProductItems
    ? "Mixed"
    : hasComboItems
      ? "Combo"
      : hasProductItems
        ? "Single"
        : "Select items";
  const appliedGstRate = taxSettings?.gst_enabled ? taxSettings.gst_rate : 0;
  const isCouponApplied = appliedCoupon?.cartSignature === checkoutItemsSignature &&
    couponInput.trim().toUpperCase() === appliedCoupon.code;
  const couponDiscount = isCouponApplied
    ? Number(appliedCoupon.discount_amount || 0)
    : 0;
  const discountedSubtotal = Math.max(0, Math.round((subtotal - couponDiscount + Number.EPSILON) * 100) / 100);
  const deliveryDistanceKm = deliverySettings &&
    deliveryCoordinates &&
    deliverySettings.store_latitude != null &&
    deliverySettings.store_longitude != null
    ? getDistanceInKilometres(
      deliverySettings.store_latitude,
      deliverySettings.store_longitude,
      deliveryCoordinates.latitude,
      deliveryCoordinates.longitude,
    )
    : null;
  const deliveryOutsideRange = form.fulfillment_type === "Delivery" &&
    deliveryDistanceKm != null &&
    deliverySettings?.max_delivery_distance > 0 &&
    deliveryDistanceKm > deliverySettings.max_delivery_distance;
  const qualifiesForFreeDelivery = form.fulfillment_type === "Delivery" &&
    (
      (deliverySettings?.free_delivery_minimum > 0 &&
        discountedSubtotal >= deliverySettings.free_delivery_minimum) ||
      (deliverySettings?.free_delivery_distance_km > 0 &&
        deliveryDistanceKm != null &&
        deliveryDistanceKm <= deliverySettings.free_delivery_distance_km)
    );
  const standardDeliveryCharge = form.fulfillment_type === "Pickup" ||
    deliveryDistanceKm == null ||
    qualifiesForFreeDelivery
    ? 0
    : roundCheckoutAmount(deliveryDistanceKm * (deliverySettings?.per_km_charge || 0));
  const expressDeliveryCharge = form.fulfillment_type === "Delivery" &&
    deliverySettings?.express_delivery &&
    expressDelivery
    ? deliverySettings.express_charge
    : 0;
  const deliveryCharge = roundCheckoutAmount(standardDeliveryCharge + expressDeliveryCharge);
  const gstAmount = taxSettings
    ? Math.round((discountedSubtotal * appliedGstRate /
      (taxSettings.tax_mode === "Tax Inclusive" ? 100 + appliedGstRate : 100) + Number.EPSILON) * 100) / 100
    : null;
  const total = taxSettings && deliverySettings &&
    (form.fulfillment_type === "Pickup" || deliveryDistanceKm != null)
    ? roundCheckoutAmount((taxSettings.tax_mode === "Tax Inclusive"
      ? discountedSubtotal
      : Math.round((discountedSubtotal + gstAmount + Number.EPSILON) * 100) / 100) + deliveryCharge)
    : null;

  const updateForm = (event) => {
    const field = event.target.name;
    if (["street_address", "city", "district", "state", "country", "zip_code", "fulfillment_type"].includes(field)) {
      setDeliveryCoordinates(null);
      setDeliveryLocationError("");
    }
    if (field === "fulfillment_type" && event.target.value === "Pickup") {
      setExpressDelivery(false);
    }
    if (["customer_name", "customer_email", "customer_phone", "street_address", "city", "district", "state", "country", "zip_code"].includes(field)) {
      setSelectedAddressId(null);
    }
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const updateState = (state) => {
    setDeliveryCoordinates(null);
    setDeliveryLocationError("");
    setSelectedAddressId(null);
    setForm((current) => ({ ...current, state }));
  };

  const selectSavedAddress = (address) => {
    setSelectedAddressId(address.id);
    setIsAddingAddress(false);
    setDeliveryCoordinates(null);
    setDeliveryLocationError("");
    setForm((current) => ({
      ...current,
      customer_name: address.customer_name || current.customer_name,
      customer_email: address.customer_email || current.customer_email,
      customer_phone: address.customer_phone || current.customer_phone,
      street_address: address.street_address,
      city: address.city,
      district: address.district,
      state: address.state,
      country: address.country,
      zip_code: address.zip_code,
    }));
    toast.success("Saved delivery address selected.");
  };

  const startNewAddress = () => {
    setSelectedAddressId(null);
    setIsAddingAddress(true);
    setAddressModalOpen(true);
    setDeliveryCoordinates(null);
    setDeliveryLocationError("");
    setAddressFormError("");
    setAddressDraft({
      label: "Home",
      customer_name: form.customer_name || user?.name || user?.username || "",
      customer_phone: form.customer_phone || user?.phone || "",
      street_address: "",
      city: "",
      district: "",
      state: "",
      country: "India",
      zip_code: "",
      is_default: savedAddresses.length === 0,
    });
  };

  const useModalAddressLocation = async () => {
    if (!navigator.geolocation) {
      toast.error("Location is not supported by this browser.");
      return;
    }
    setAddressLocating(true);
    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 60000,
        });
      });
      const { latitude, longitude } = position.coords;
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
        { headers: { "Accept-Language": "en" } },
      );
      if (!response.ok) throw new Error("Address lookup failed. Please enter your address manually.");
      const result = await response.json();
      const address = result.address;
      if (!address) throw new Error("Could not find an address for your current location.");
      const city = address.city || address.town || address.village || address.municipality || address.suburb || "";
      const matchedState = [...INDIAN_STATES, ...INDIAN_UNION_TERRITORIES]
        .find((state) => state.toLowerCase() === address.state?.toLowerCase()) || "";
      setAddressDraft((current) => ({
        ...current,
        street_address: [
          address.house_number,
          address.road || address.pedestrian || address.footway,
          address.neighbourhood || address.suburb,
        ].filter(Boolean).join(", ").slice(0, 255) || current.street_address,
        city: city || current.city,
        district: address.state_district || address.county || current.district,
        state: matchedState || current.state,
        country: address.country || current.country,
        zip_code: address.postcode || current.zip_code,
      }));
      toast.success("Address details filled from your current location.");
    } catch (error) {
      if (error && typeof error.code === "number") {
        const messages = {
          1: "Location permission was denied. Allow location access or enter your address manually.",
          2: "Your current location is unavailable. Please try again or enter your address manually.",
          3: "Location request timed out. Please try again.",
        };
        toast.error(messages[error.code] || "Unable to get your current location.");
      } else {
        toast.error(error.message || "Unable to look up your current address.");
      }
    } finally {
      setAddressLocating(false);
    }
  };

  const saveNewAddress = async (event) => {
    event.preventDefault();
    setAddressSaving(true);
    setAddressFormError("");
    try {
      const { data } = await api.post("/users/me/addresses", addressDraft);
      if (!data?.id) throw new Error("The server returned an invalid saved address.");
      setSavedAddresses((current) => {
        const next = current.filter((address) => Number(address.id) !== Number(data.id));
        return [data, ...next];
      });
      selectSavedAddress(data);
      setAddressModalOpen(false);
      setIsAddingAddress(false);
      toast.success("Address saved.");
    } catch (error) {
      const message = error.response?.data?.message || error.message || "Could not save your address.";
      setAddressFormError(message);
      toast.error(message);
    } finally {
      setAddressSaving(false);
    }
  };

  const useCurrentLocation = async () => {
    if (!navigator.geolocation) {
      toast.error("Location is not supported by this browser.");
      return;
    }

    deliveryLookupRef.current.sequence += 1;
    deliveryLookupRef.current.controller?.abort();
    deliveryLookupRef.current.controller = null;
    setCalculatingDelivery(false);
    setDeliveryLocationError("");
    setLocating(true);
    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 60000,
        });
      });
      const { latitude, longitude } = position.coords;
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
        { headers: { "Accept-Language": "en" } },
      );
      if (!response.ok) throw new Error("Address lookup failed. Please enter your address manually.");

      const result = await response.json();
      const address = result.address;
      if (!address) throw new Error("Could not find an address for your current location.");

      const city = address.city || address.town || address.village || address.municipality || address.suburb || "";
      const streetAddress = [
        address.house_number,
        address.road || address.pedestrian || address.footway,
        address.neighbourhood || address.suburb,
      ].filter(Boolean).join(", ");
      const locationFields = {
        street_address: (streetAddress || result.name || "").slice(0, 255),
        city,
        district: address.state_district || address.county || "",
        state: address.state || "",
        country: address.country || "",
        zip_code: address.postcode || "",
      };
      if (!Object.values(locationFields).some(Boolean)) {
        throw new Error("Could not find delivery address details for your current location.");
      }

      setForm((current) => ({
        ...current,
        ...Object.fromEntries(Object.entries(locationFields).filter(([, value]) => value)),
      }));
      setDeliveryCoordinates({ latitude, longitude });
      setSelectedAddressId(null);
      toast.success("Delivery address filled from your current location.");
    } catch (error) {
      if (error && typeof error.code === "number") {
        const messages = {
          1: "Location permission was denied. Allow location access or enter your address manually.",
          2: "Your current location is unavailable. Please try again or enter your address manually.",
          3: "Location request timed out. Please try again.",
        };
        toast.error(messages[error.code] || "Unable to get your current location.");
      } else {
        toast.error(error.message || "Unable to look up your current address.");
      }
    } finally {
      setLocating(false);
    }
  };

  const calculateDeliveryFromAddress = async () => {
    if (
      !deliverySettings ||
      deliverySettings.store_latitude == null ||
      deliverySettings.store_longitude == null
    ) {
      toast.error("Store coordinates are not set, so distance-based delivery charges cannot be calculated.");
      return;
    }

    const requiredFields = ["street_address", "city", "state", "country", "zip_code"];
    if (requiredFields.some((field) => !form[field].trim())) {
      toast.error("Enter the street address, city, state, country, and PIN code before calculating delivery charges.");
      return;
    }

    deliveryLookupRef.current.sequence += 1;
    deliveryLookupRef.current.controller?.abort();
    setCalculatingDelivery(true);
    setDeliveryLocationError("");
    const requestSequence = deliveryLookupRef.current.sequence;
    const controller = new AbortController();
    deliveryLookupRef.current.controller = controller;
    try {
      const query = [
        form.street_address,
        form.city,
        form.district,
        form.state,
        form.zip_code,
        form.country,
      ].filter(Boolean).join(", ");
      const coordinates = await geocodeDeliveryAddress(query, controller.signal);
      if (requestSequence !== deliveryLookupRef.current.sequence) return;
      setDeliveryCoordinates(coordinates);
      toast.success("Delivery charge calculated from the entered address.");
    } catch (error) {
      if (error.name === "AbortError" || requestSequence !== deliveryLookupRef.current.sequence) return;
      setDeliveryLocationError(error.message || "Unable to calculate delivery charges for this address.");
      toast.error(error.message || "Unable to calculate delivery charges for this address.");
    } finally {
      if (requestSequence === deliveryLookupRef.current.sequence) {
        deliveryLookupRef.current.controller = null;
        setCalculatingDelivery(false);
      }
    }
  };

  useEffect(() => {
    const requiredFields = ["street_address", "city", "state", "country", "zip_code"];
    if (
      form.fulfillment_type !== "Delivery" ||
      deliveryCoordinates ||
      !deliverySettings ||
      deliverySettings.store_latitude == null ||
      deliverySettings.store_longitude == null ||
      requiredFields.some((field) => !form[field].trim())
    ) {
      return undefined;
    }

    const query = [
      form.street_address,
      form.city,
      form.district,
      form.state,
      form.zip_code,
      form.country,
    ].filter(Boolean).join(", ");
    const controller = new AbortController();
    const requestSequence = ++deliveryLookupRef.current.sequence;
    const timeout = setTimeout(async () => {
      if (requestSequence !== deliveryLookupRef.current.sequence) return;
      deliveryLookupRef.current.controller = controller;
      setCalculatingDelivery(true);
      setDeliveryLocationError("");
      try {
        const coordinates = await geocodeDeliveryAddress(query, controller.signal);
        if (requestSequence === deliveryLookupRef.current.sequence) {
          setDeliveryCoordinates(coordinates);
        }
      } catch (error) {
        if (error.name !== "AbortError" && requestSequence === deliveryLookupRef.current.sequence) {
          setDeliveryLocationError(error.message || "Unable to calculate delivery charges for this address.");
        }
      } finally {
        if (requestSequence === deliveryLookupRef.current.sequence) {
          deliveryLookupRef.current.controller = null;
          setCalculatingDelivery(false);
        }
      }
    }, 1000);

    return () => {
      clearTimeout(timeout);
      if (requestSequence === deliveryLookupRef.current.sequence) {
        deliveryLookupRef.current.sequence += 1;
        controller.abort();
        if (deliveryLookupRef.current.controller === controller) {
          deliveryLookupRef.current.controller = null;
          setCalculatingDelivery(false);
        }
      }
    };
  }, [
    form.fulfillment_type,
    form.street_address,
    form.city,
    form.district,
    form.state,
    form.country,
    form.zip_code,
    deliveryCoordinates,
    deliverySettings,
  ]);

  const finishOrder = async (data) => {
    if (!data?.order_id) {
      throw new Error("The order was created but no order number was returned.");
    }
    if (!buyNowItem) {
      await clearCart();
    } else {
      sessionStorage.removeItem("qf_buy_now_item");
      setBuyNowItem(null);
    }
    toast.success("Your order has been placed.");
    navigate("/account?tab=orders", { replace: true });
  };

  const getCheckoutPayload = () => ({
    ...form,
    ...(buyNowItem ? {
      buy_now_items: [{
        product_id: buyNowItem.product_id,
        combo_id: buyNowItem.combo_id,
        quantity: buyNowItem.quantity,
        variant_color: buyNowItem.variant_color,
        variant_size: buyNowItem.variant_size,
      }].map((item) => Object.fromEntries(
        Object.entries(item).filter(([, value]) => value !== undefined && value !== null),
      )),
    } : {}),
    ...(form.fulfillment_type === "Pickup" ? {
      street_address: "",
      city: "",
      district: "",
      state: "",
      country: "",
      zip_code: "",
    } : {}),
    delivery_latitude: deliveryCoordinates?.latitude ?? null,
    delivery_longitude: deliveryCoordinates?.longitude ?? null,
    express_delivery: form.fulfillment_type === "Delivery" && expressDelivery,
    coupon_code: isCouponApplied
      ? appliedCoupon.code
      : "",
  });

  const applyCoupon = async () => {
    const code = couponInput.trim();
    if (!code || couponLoading || submitting) return;
    setCouponLoading(true);
    try {
      const { data } = await api.post("/orders/checkout/apply-coupon", {
        ...getCheckoutPayload(),
        coupon_code: code,
      });
      if (!data?.coupon?.code || !Number.isFinite(Number(data.coupon.discount_amount))) {
        throw new Error("The server returned an invalid coupon response.");
      }
      setAppliedCoupon({
        ...data.coupon,
        cartSignature: checkoutItemsSignature,
      });
      setCouponInput(data.coupon.code);
      toast.success("Coupon applied successfully.");
    } catch (error) {
      setAppliedCoupon(null);
      toast.error(error.response?.data?.message || error.message || "Could not apply this coupon.");
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
  };

  const verifyRazorpayPayment = async (paymentResponse) => {
    setSubmitting(true);
    try {
      const { data } = await api.post("/orders/checkout/verify-payment", {
        ...getCheckoutPayload(),
        ...paymentResponse,
      });
      await finishOrder(data);
    } catch (error) {
      console.error("Razorpay payment verification failed:", error);
      toast.error(error.response?.data?.message || "Payment was received but order verification failed. Please contact support.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting || checkoutItems.length === 0) return;
    if (form.fulfillment_type === "Delivery" && !form.state) {
      toast.error("Select your state or union territory.");
      return;
    }
    if (!taxSettings) {
      toast.error("Current GST settings are unavailable. Please retry before placing your order.");
      return;
    }
    if (!deliverySettings) {
      toast.error("Current delivery settings are unavailable. Please retry before placing your order.");
      return;
    }
    if (form.fulfillment_type === "Delivery" && deliveryDistanceKm == null) {
      toast.error("Select or enable your delivery location and calculate the delivery charge before checkout.");
      return;
    }
    if (deliveryOutsideRange) {
      toast.error(`Delivery is available only within ${deliverySettings.max_delivery_distance} km of our store.`);
      return;
    }

    setSubmitting(true);
    let paymentModalOpened = false;
    const checkoutPayload = getCheckoutPayload();
    try {
      if (form.payment_method === "Cash") {
        const { data } = await api.post("/orders/checkout", checkoutPayload);
        await finishOrder(data);
        return;
      }

      const { data: paymentOrder } = await api.post("/orders/checkout/payment-order", checkoutPayload);
      if (!await loadRazorpay()) {
        throw new Error("Could not load Razorpay checkout. Please try again.");
      }
      const checkout = new window.Razorpay({
        key: paymentOrder.key_id,
        amount: paymentOrder.amount,
        currency: paymentOrder.currency,
        name: "Shiva Furniture's",
        description: "Furniture order payment",
        order_id: paymentOrder.order_id,
        prefill: {
          name: form.customer_name,
          email: form.customer_email,
          contact: form.customer_phone,
        },
        theme: { color: "#351d0e" },
        handler: verifyRazorpayPayment,
        modal: {
          ondismiss: () => {
            paymentModalOpened = false;
            setSubmitting(false);
            toast("Payment cancelled. Your cart is unchanged.");
          },
        },
      });
      checkout.on("payment.failed", (event) => {
        toast.error(event.error?.description || "Payment failed. Please try again.");
        paymentModalOpened = false;
        setSubmitting(false);
      });
      paymentModalOpened = true;
      checkout.open();
    } catch (error) {
      paymentModalOpened = false;
      console.error("Checkout failed:", error);
      toast.error(error.response?.data?.message || error.message || "Could not place your order.");
    } finally {
      if (!paymentModalOpened) setSubmitting(false);
    }
  };

  const fieldClass = "mt-1.5 w-full rounded-lg border border-[#e5d8ca] bg-white px-3 py-2.5 text-sm text-[#351d0e] outline-none transition focus:border-[#ab440d] focus:ring-2 focus:ring-[#ab440d]/10";
  const labelClass = "block text-xs font-semibold text-[#4c3525]";
  const showAddressForm = isAddingAddress || !selectedAddressId;

  return (
    <>
      {addressModalOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#21140d]/55 p-3 backdrop-blur-sm sm:p-6"
          onClick={(event) => {
            if (event.target === event.currentTarget && !addressSaving) {
              setAddressModalOpen(false);
              setIsAddingAddress(false);
              setAddressFormError("");
            }
          }}
        >
          <section
            ref={addressModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="address-dialog-title"
            tabIndex={-1}
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/60 bg-white shadow-2xl outline-none"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#f1e7dd] bg-gradient-to-r from-[#fff5eb] to-white px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#fff0df] text-[#ab440d]">
                  <MapPin size={21} />
                </span>
                <div>
                  <h3 id="address-dialog-title" className="text-lg font-extrabold text-[#351d0e]">Add New Address</h3>
                  <p className="mt-0.5 text-xs text-[#806d5d]">Enter the delivery details for this address.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAddressModalOpen(false);
                  setIsAddingAddress(false);
                  setAddressFormError("");
                }}
                disabled={addressSaving}
                aria-label="Close address form"
                className="rounded-lg p-2 text-[#806d5d] transition hover:bg-[#f5e9dd] hover:text-[#351d0e] disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveNewAddress} className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
                <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                  <label className="block text-xs font-bold">
                    Address label
                    <input
                      className={fieldClass}
                      value={addressDraft.label}
                      maxLength={40}
                      onChange={(event) => setAddressDraft((current) => ({ ...current, label: event.target.value }))}
                      placeholder="Home, Office..."
                      required
                    />
                  </label>
                  <label className="block text-xs font-bold">
                    Full name
                    <input
                      className={fieldClass}
                      value={addressDraft.customer_name}
                      maxLength={120}
                      onChange={(event) => setAddressDraft((current) => ({ ...current, customer_name: event.target.value }))}
                      placeholder="Enter your full name"
                      autoComplete="name"
                      required
                    />
                  </label>
                  <label className="block text-xs font-bold">
                    Phone number
                    <input
                      className={fieldClass}
                      type="tel"
                      value={addressDraft.customer_phone}
                      maxLength={32}
                      onChange={(event) => setAddressDraft((current) => ({ ...current, customer_phone: event.target.value }))}
                      placeholder="e.g. 9876543210"
                      autoComplete="tel"
                      required
                    />
                  </label>
                  <div className="sm:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="address-street" className="text-xs font-bold">Street address</label>
                      <button
                        type="button"
                        onClick={useModalAddressLocation}
                        disabled={addressLocating || addressSaving}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#ab440d]/50 px-3 py-1.5 text-xs font-bold text-[#ab440d] transition hover:bg-[#fff7ef] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {addressLocating ? <LoaderCircle className="animate-spin" size={14} /> : <LocateFixed size={14} />}
                        {addressLocating ? "Finding..." : "Use current location"}
                      </button>
                    </div>
                    <input
                      id="address-street"
                      className={fieldClass}
                      value={addressDraft.street_address}
                      maxLength={255}
                      onChange={(event) => setAddressDraft((current) => ({ ...current, street_address: event.target.value }))}
                      placeholder="House number, street, area, landmark"
                      autoComplete="street-address"
                      required
                    />
                  </div>
                  <label className="block text-xs font-bold">
                    City
                    <input
                      className={fieldClass}
                      value={addressDraft.city}
                      maxLength={191}
                      onChange={(event) => setAddressDraft((current) => ({ ...current, city: event.target.value }))}
                      placeholder="e.g. Chennai"
                      autoComplete="address-level2"
                      required
                    />
                  </label>
                  <label className="block text-xs font-bold">
                    District <span className="font-normal text-[#8b735e]">(optional)</span>
                    <input
                      className={fieldClass}
                      value={addressDraft.district}
                      maxLength={191}
                      onChange={(event) => setAddressDraft((current) => ({ ...current, district: event.target.value }))}
                      placeholder="e.g. Chennai"
                    />
                  </label>
                  <label className="block text-xs font-bold">
                    State
                    <select
                      className={fieldClass}
                      value={addressDraft.state}
                      onChange={(event) => setAddressDraft((current) => ({ ...current, state: event.target.value }))}
                      autoComplete="address-level1"
                      required
                    >
                      <option value="" disabled>Select a state or union territory</option>
                      <optgroup label="States">
                        {INDIAN_STATES.map((state) => <option key={state} value={state}>{state}</option>)}
                      </optgroup>
                      <optgroup label="Union territories">
                        {INDIAN_UNION_TERRITORIES.map((state) => <option key={state} value={state}>{state}</option>)}
                      </optgroup>
                    </select>
                  </label>
                  <label className="block text-xs font-bold">
                    Country
                    <input
                      className={fieldClass}
                      value={addressDraft.country}
                      maxLength={191}
                      onChange={(event) => setAddressDraft((current) => ({ ...current, country: event.target.value }))}
                      placeholder="e.g. India"
                      autoComplete="country-name"
                      required
                    />
                  </label>
                  <label className="block text-xs font-bold">
                    PIN code
                    <input
                      className={fieldClass}
                      value={addressDraft.zip_code}
                      maxLength={32}
                      onChange={(event) => setAddressDraft((current) => ({ ...current, zip_code: event.target.value }))}
                      placeholder="e.g. 600001"
                      autoComplete="postal-code"
                      required
                    />
                  </label>
                  <label className="flex items-center gap-2 self-end pb-2 text-xs font-semibold text-[#5b4839]">
                    <input
                      type="checkbox"
                      checked={addressDraft.is_default}
                      onChange={(event) => setAddressDraft((current) => ({ ...current, is_default: event.target.checked }))}
                      className="h-4 w-4 accent-[#ab440d]"
                    />
                    Set as default address
                  </label>
                </div>
                {addressFormError && <p role="alert" className="mt-3 text-sm text-red-700">{addressFormError}</p>}
              </div>
              <div className="flex flex-wrap justify-end gap-2 border-t border-[#f1e7dd] bg-[#fffdfa] px-5 py-4 sm:px-6">
                <button
                  type="button"
                  onClick={() => {
                    setAddressModalOpen(false);
                    setIsAddingAddress(false);
                    setAddressFormError("");
                  }}
                  disabled={addressSaving}
                  className="rounded-lg border border-[#edc9a9] px-4 py-2.5 text-xs font-bold text-[#5b3821] transition hover:bg-white disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addressSaving}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-bold text-white transition hover:bg-primary-dark disabled:opacity-60"
                >
                  {addressSaving ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} />}
                  {addressSaving ? "Saving..." : "Save Address"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      <section aria-labelledby="checkout-page-title" className="relative flex min-h-[126px] items-center overflow-hidden bg-[#fff3e6] text-[#351d0e] sm:min-h-[142px]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/pageheader.webp')" }}
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#fff3e3]/45 via-[#fff3e3]/30 to-[#fff3e3]/30" />
        <PageContainer className="relative z-10 py-4">
          <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-2 text-[11px] font-medium text-[#49372c] sm:text-xs">
            <Link to="/" className="hover:text-[#ab440d]">Home</Link>
            <span aria-hidden="true">›</span>
            <span>Cart</span>
            <span aria-hidden="true">›</span>
            <span aria-current="page">Checkout</span>
          </nav>
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#ab440d] text-white shadow-sm sm:h-12 sm:w-12">
              <ShoppingBag size={21} />
            </span>
            <div>
              <h1 id="checkout-page-title" className="text-3xl font-black leading-none tracking-tight text-[#3d2112] sm:text-4xl">Checkout</h1>
              <p className="mt-1 text-xs text-[#49372c] sm:text-sm">Complete your order in a few simple steps.</p>
            </div>
          </div>
        </PageContainer>
      </section>
      <main className="relative min-h-[65vh] overflow-x-clip bg-[#fffaf6] py-5 sm:py-6">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 bottom-8 h-64 w-64 rounded-full bg-[#f4d8bd]/35 blur-3xl" />
          <div className="absolute -right-24 top-10 h-72 w-72 rounded-full bg-[#ffdfc5]/40 blur-3xl" />
        </div>
        <PageContainer>
          {loadingCart && !buyNowItem ? (
            <div className="mt-6 rounded-xl border border-[#e5d8ca] bg-white p-8 text-center text-sm text-[#8b735e]">Loading checkout...</div>
          ) : checkoutItems.length === 0 ? (
            <section className="mx-auto mt-8 max-w-xl rounded-2xl border border-dashed border-[#d9c4aa] bg-white px-5 py-14 text-center">
              <h1 className="text-xl font-semibold text-[#351d0e]">Your cart is empty</h1>
              <p className="mt-2 text-sm text-[#8b735e]">Add something beautiful before checking out.</p>
              <Link to="/shop" className="mt-6 inline-flex rounded-lg bg-[#351d0e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#ab440d]">
                Browse furniture
              </Link>
            </section>
          ) : (
            <>
              <header className="mb-4 flex flex-col gap-4 rounded-2xl border border-[#f1e4d8] bg-white/85 px-4 py-4 shadow-[0_5px_18px_rgba(74,38,19,0.05)] sm:px-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-2xl font-black leading-tight text-[#351d0e] sm:text-3xl">Complete Your Order</h2>
                  <p className="mt-1 text-xs text-[#725d4b] sm:text-sm">Review details, choose a payment method and place your order.</p>
                </div>
                <ol aria-label="Checkout progress" className="flex w-full max-w-[500px] items-center justify-between gap-2 sm:gap-4 lg:ml-auto">
                  <li className="flex shrink-0 flex-col items-center gap-1 text-[11px] font-semibold text-[#ab440d] sm:text-xs">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ab440d] text-white shadow-sm"><ShoppingBag size={16} /></span>
                    Cart
                  </li>
                  <li aria-hidden="true" className="h-px flex-1 bg-[#ab440d]" />
                  <li aria-current="step" className="flex shrink-0 flex-col items-center gap-1 text-[11px] font-bold text-[#351d0e] sm:text-xs">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ab440d] text-white shadow-sm">
                      {form.fulfillment_type === "Pickup" ? <Store size={17} /> : <MapPin size={17} />}
                    </span>
                    {form.fulfillment_type}
                  </li>
                  <li aria-hidden="true" className="h-px flex-1 bg-[#d9c9b9]" />
                  <li className="flex shrink-0 flex-col items-center gap-1 text-[11px] text-[#8b735e] sm:text-xs">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#d9c9b9] bg-white"><CreditCard size={16} /></span>
                    Payment
                  </li>
                  <li aria-hidden="true" className="h-px flex-1 bg-[#d9c9b9]" />
                  <li className="flex shrink-0 flex-col items-center gap-1 text-[11px] text-[#8b735e] sm:text-xs">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#d9c9b9] bg-white"><Check size={16} /></span>
                    Complete
                  </li>
                </ol>
              </header>

            <form onSubmit={handleSubmit} className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.62fr)_minmax(330px,0.95fr)]">
              <section className="space-y-3">
                <fieldset className="rounded-2xl border border-[#eadccd] bg-white px-4 py-3 shadow-[0_5px_18px_rgba(74,38,19,0.06)] sm:px-5">
                  <legend className="flex items-center gap-2 pt-3 text-sm font-extrabold text-[#351d0e]">
                    <MapPin size={17} className="text-[#ab440d]" /> Delivery Option
                  </legend>
                  <div className="mt-1 grid gap-3 sm:grid-cols-2">
                    {[
                      { value: "Delivery", label: "Home Delivery", description: "Deliver to your address", Icon: Truck },
                      { value: "Pickup", label: "Store Pickup", description: "Collect from our nearest store", Icon: Store },
                    ].map(({ value, label, description, Icon }) => (
                      <label
                        key={value}
                        className={`flex min-h-[54px] cursor-pointer items-center gap-3 rounded-xl border p-2.5 transition ${
                          form.fulfillment_type === value
                            ? "border-[#ab440d] bg-[#fff7ef] shadow-sm"
                            : "border-[#e5d8ca] bg-white hover:border-[#ab440d]/60"
                        } ${submitting ? "cursor-not-allowed opacity-60" : ""}`}
                      >
                        <input
                          type="radio"
                          name="fulfillment_type"
                          value={value}
                          checked={form.fulfillment_type === value}
                          onChange={updateForm}
                          disabled={submitting}
                          className="sr-only"
                        />
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff0df] text-[#ab440d]">
                          <Icon size={20} />
                        </span>
                        <span>
                          <span className="block text-sm font-bold text-[#351d0e]">{label}</span>
                          <span className="mt-0.5 block text-xs text-[#8b735e]">{description}</span>
                        </span>
                        <span className={`ml-auto flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          form.fulfillment_type === value
                            ? "border-[#ab440d] bg-[#ab440d] text-white"
                            : "border-[#d9c9b9] bg-white text-transparent"
                        }`}>
                          <Check size={12} />
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {form.fulfillment_type === "Delivery" && (
                  <section className="rounded-2xl border border-[#eadccd] bg-white p-4 shadow-[0_5px_18px_rgba(74,38,19,0.06)] sm:px-5">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#351d0e]">
                        <MapPin size={17} className="text-[#ab440d]" /> Delivery Address
                      </h3>
                      <button
                        type="button"
                        onClick={startNewAddress}
                        className="inline-flex items-center gap-1 rounded-full border border-[#ab440d]/50 px-3 py-1.5 text-[11px] font-bold text-[#ab440d] transition hover:bg-[#fff7ef]"
                      >
                        <Plus size={14} />
                        Add New Address
                      </button>
                    </div>
                    <div className="relative max-w-[360px]">
                      <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8b735e]" size={16} />
                      <input
                        type="search"
                        value={addressSearch}
                        onChange={(event) => setAddressSearch(event.target.value)}
                        placeholder="Search saved addresses..."
                        aria-label="Search saved delivery addresses"
                        className={`${fieldClass} mt-0 py-2.5 pl-9`}
                      />
                    </div>
                    {isLoadingAddresses ? (
                      <p className="mt-2 text-xs text-[#8b735e]">Loading saved addresses...</p>
                    ) : savedAddresses.length === 0 ? (
                      <p className="mt-2 text-xs text-[#8b735e]">No saved addresses yet. Add your delivery address below.</p>
                    ) : !addressSearch.trim() ? (
                      <p className="mt-2 text-xs text-[#8b735e]">Search by name, phone, street, city, or PIN code to find a saved address.</p>
                    ) : filteredAddresses.length === 0 ? (
                      <p className="mt-2 text-xs text-[#8b735e]">No saved addresses match your search.</p>
                    ) : (
                      <div className="mt-3 grid max-h-40 gap-2 overflow-y-auto sm:grid-cols-2">
                        {filteredAddresses.map((address) => (
                          <button
                            key={address.id}
                            type="button"
                            onClick={() => selectSavedAddress(address)}
                            aria-pressed={selectedAddressId === address.id}
                            className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                              selectedAddressId === address.id
                                ? "border-[#ab440d] bg-[#fff7ef] shadow-sm"
                                : "border-[#e5d8ca] bg-white hover:border-[#ab440d]/60"
                            }`}
                          >
                            <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
                              selectedAddressId === address.id
                                ? "border-[#ab440d] bg-[#ab440d] text-white"
                                : "border-[#d9c9b9] text-transparent"
                            }`}><Check size={12} /></span>
                            <span className="min-w-0 text-xs">
                              <span className="block font-bold text-[#351d0e]">{address.customer_name || "Saved address"}</span>
                              <span className="mt-0.5 block text-[#8b735e]">
                                {[address.street_address, address.city, address.state, address.zip_code].filter(Boolean).join(", ")}
                              </span>
                              {address.customer_phone && <span className="mt-1 block text-[#8b735e]">{address.customer_phone}</span>}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    {selectedAddressId && !deliveryCoordinates && (
                      <button
                        type="button"
                        onClick={calculateDeliveryFromAddress}
                        disabled={calculatingDelivery || locating || submitting}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#ab440d]/50 px-3 py-1.5 text-xs font-bold text-[#ab440d] transition hover:bg-[#fff7ef] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {calculatingDelivery
                          ? <LoaderCircle className="animate-spin" size={14} />
                          : <Truck size={14} />}
                        {calculatingDelivery ? "Calculating..." : "Calculate delivery for this address"}
                      </button>
                    )}
                  </section>
                )}

                {showAddressForm && (
                <div className="rounded-2xl border border-[#eadccd] bg-white p-4 shadow-[0_5px_18px_rgba(74,38,19,0.06)] sm:p-5">
                  <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#351d0e]">
                    <UserRound size={17} className="text-[#ab440d]" /> Customer Details
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <label className={labelClass}>
                      Full Name *
                      <input className={fieldClass} name="customer_name" value={form.customer_name} onChange={updateForm} autoComplete="name" required maxLength={191} />
                    </label>
                    <label className={labelClass}>
                      Phone Number *
                      <input className={fieldClass} name="customer_phone" value={form.customer_phone} onChange={updateForm} type="tel" autoComplete="tel" required maxLength={32} />
                    </label>
                    <label className={labelClass}>
                      Email Address
                      <input className={fieldClass} name="customer_email" value={form.customer_email} onChange={updateForm} type="email" autoComplete="email" maxLength={191} />
                    </label>
                  </div>

                  {form.fulfillment_type === "Delivery" && (
                    <section className="mt-5 rounded-xl border border-[#eee4d8] bg-[#fffdfa] p-4">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-[#351d0e]">
                          <MapPin size={17} className="text-[#ab440d]" /> Delivery Address
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={useCurrentLocation}
                            disabled={locating || calculatingDelivery || submitting}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#ab440d]/50 px-3 py-1.5 text-xs font-bold text-[#ab440d] transition hover:bg-[#fff7ef] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {locating ? <LoaderCircle className="animate-spin" size={14} /> : <LocateFixed size={14} />}
                            {locating ? "Finding..." : "Use Current Location"}
                          </button>
                        </div>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <label className={`${labelClass} sm:col-span-2 lg:col-span-4`}>
                          Street Address *
                          <textarea className={fieldClass} name="street_address" value={form.street_address} onChange={updateForm} autoComplete="street-address" placeholder="House/flat no., street, and landmark" rows={2} required maxLength={255} disabled={calculatingDelivery} />
                        </label>
                        <label className={labelClass}>
                          City *
                          <input className={fieldClass} name="city" value={form.city} onChange={updateForm} autoComplete="address-level2" placeholder="e.g. Chennai" required maxLength={191} disabled={calculatingDelivery} />
                        </label>
                        <label className={labelClass}>
                          District
                          <input className={fieldClass} name="district" value={form.district} onChange={updateForm} placeholder="e.g. Chennai" maxLength={191} disabled={calculatingDelivery} />
                        </label>
                        <div className={labelClass}>
                          <span id="checkout-state-label">State *</span>
                          <StateCombobox
                            value={form.state}
                            onChange={updateState}
                            disabled={calculatingDelivery}
                            required
                            labelId="checkout-state-label"
                          />
                        </div>
                        <label className={labelClass}>
                          PIN Code *
                          <input className={fieldClass} name="zip_code" value={form.zip_code} onChange={updateForm} autoComplete="postal-code" placeholder="e.g. 600001" required maxLength={32} disabled={calculatingDelivery} />
                        </label>
                        <label className={`${labelClass} sm:col-span-2 lg:col-span-2`}>
                          Country *
                          <input className={fieldClass} name="country" value={form.country} onChange={updateForm} autoComplete="country-name" required maxLength={191} disabled={calculatingDelivery} />
                        </label>
                        <div className="flex items-end justify-end sm:col-span-2 lg:col-span-2">
                          <button
                            type="button"
                            onClick={calculateDeliveryFromAddress}
                            disabled={calculatingDelivery || locating || submitting}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#ab440d]/50 px-3 py-1.5 text-xs font-bold text-[#ab440d] transition hover:bg-[#fff7ef] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {calculatingDelivery
                              ? <LoaderCircle className="animate-spin" size={14} />
                              : <Truck size={14} />}
                            {calculatingDelivery ? "Calculating..." : "Calculate Delivery Charge"}
                          </button>
                        </div>
                      </div>
                    </section>
                  )}

                </div>
                )}

                <section className="rounded-2xl border border-[#eadccd] bg-white p-4 shadow-[0_5px_18px_rgba(74,38,19,0.06)] sm:p-5">
                  <section className="rounded-xl border border-[#eee4d8] bg-[#fffdfa] p-4">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#351d0e]">
                      <CreditCard size={17} className="text-[#ab440d]" /> Payment Method
                    </h3>
                    <div className="grid gap-3">
                      <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                        form.payment_method === "Razorpay" ? "border-[#ab440d] bg-[#fff7ef]" : "border-[#e5d8ca] hover:border-[#ab440d]/60"
                      } ${submitting ? "cursor-not-allowed opacity-60" : ""}`}>
                        <input type="radio" name="payment_method" value="Razorpay" checked={form.payment_method === "Razorpay"} onChange={updateForm} disabled={submitting} className="sr-only" />
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#fff0df] text-[#ab440d]"><CreditCard size={20} /></span>
                        <span>
                          <span className="block text-sm font-bold text-[#351d0e]">Pay Online</span>
                          <span className="mt-0.5 block text-xs text-[#8b735e]">UPI, cards and netbanking</span>
                        </span>
                        {form.payment_method === "Razorpay" && <Check size={17} className="ml-auto shrink-0 text-[#ab440d]" />}
                      </label>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#f0e5db] pt-3">
                      <span className="mr-1 text-[10px] font-bold text-[#57483c]">Accepted Payment Methods</span>
                      {[
                        ["UPI", "text-[#5b3b87]"],
                        ["VISA", "text-[#1a1f71]"],
                        ["MC", "text-[#e10b18]"],
                        ["RuPay", "text-[#1468b3]"],
                        ["AMEX", "text-[#2672b8]"],
                        ["Net Banking", "text-[#3f5b39]"],
                      ].map(([label, color]) => (
                        <span key={label} className={`rounded-md border border-[#eee4d8] bg-white px-2 py-1 text-[9px] font-black ${color}`}>
                          {label}
                        </span>
                      ))}
                    </div>
                  </section>
                  <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#278044]">
                    <ShieldCheck size={15} />
                    100% Secure Payment
                  </p>
                </section>
              </section>

              <aside className="self-start lg:sticky lg:top-24">
                <section className="overflow-hidden rounded-2xl border border-[#eadccd] bg-white shadow-[0_8px_24px_rgba(74,38,19,0.08)]">
                  <div className="flex items-center justify-between gap-3 border-b border-[#eee4d8] px-4 py-3.5 sm:px-5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fff0df] text-[#ab440d]"><ShoppingBag size={18} /></span>
                      <div>
                        <h2 className="text-lg font-extrabold text-[#351d0e]">Order Summary</h2>
                        <p className="text-xs text-[#8b735e]">
                          Order type: <span className="font-bold text-[#ab440d]">{orderComposition}</span>
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#725d4b]">{checkoutItems.length} {checkoutItems.length === 1 ? "item" : "items"}</span>
                  </div>
                  <div className="p-4 sm:p-5">
                    <ul className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
                      {checkoutItems.map((item) => (
                        <li key={item.id} className="flex items-center justify-between gap-3 border-b border-[#f0e8df] pb-3 last:border-0">
                          <div className="flex min-w-0 items-center gap-3">
                            <img src={item.image || "/images/shiva-furnitures-logo-transparent.webp"} alt="" className="h-16 w-16 shrink-0 rounded-lg bg-[#f7efe5] p-1 object-contain" />
                            <div className="min-w-0">
                              <p className="line-clamp-1 text-sm font-bold text-[#351d0e]">{item.name}</p>
                              <p className="mt-1 text-[11px] text-[#8b735e]">
                                {item.colorName || item.size
                                  ? [item.colorName, item.size].filter(Boolean).join(" · ")
                                  : item.item_type === "combo" ? "Furniture combo" : "Furniture"}
                                {" · "}Qty {item.quantity}
                              </p>
                              {item.item_type === "combo" && item.combo_items?.length > 0 && (
                                <p className="mt-0.5 text-[10px] text-[#8b735e]">
                                  Includes {item.combo_items.length} {item.combo_items.length === 1 ? "product" : "products"}
                                </p>
                              )}
                            </div>
                          </div>
                          <span className="shrink-0 text-sm font-extrabold text-[#351d0e]">
                            {formatCheckoutAmount(Number(item.price || 0) * Number(item.quantity || 0))}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 space-y-2 border-t border-[#eee4d8] pt-3 text-xs sm:text-sm">
                      <div className="rounded-xl border border-dashed border-[#f1d8c5] bg-[#fffaf4] p-2.5">
                        <label htmlFor="checkout-coupon" className="mb-2 block font-bold text-[#351d0e]">
                          Have a Coupon Code?
                        </label>
                        <div className="flex gap-2">
                          <input
                            id="checkout-coupon"
                            type="text"
                            value={couponInput}
                            onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
                            placeholder="Enter coupon code"
                            maxLength={64}
                            disabled={couponLoading || submitting}
                            className="min-w-0 flex-1 rounded-lg border border-[#e5d8ca] bg-white px-3 py-2 text-xs uppercase outline-none focus:border-[#ab440d] disabled:opacity-60"
                          />
                          {isCouponApplied ? (
                            <button
                              type="button"
                              onClick={removeCoupon}
                              disabled={submitting}
                              className="rounded-lg border border-[#e5d8ca] px-3 py-2 text-xs font-bold text-[#725d4b] hover:bg-white disabled:opacity-60"
                            >
                              Remove
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={applyCoupon}
                              disabled={!couponInput.trim() || couponLoading || submitting}
                              className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#ab440d] to-[#ab440d] px-4 py-2 text-xs font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {couponLoading && <LoaderCircle size={13} className="animate-spin" />}
                              Apply
                            </button>
                          )}
                        </div>
                        {isCouponApplied && (
                          <p className="mt-2 text-xs font-semibold text-[#278044]">
                            {appliedCoupon.name} applied
                          </p>
                        )}
                      </div>
                      {form.fulfillment_type === "Delivery" && deliverySettings?.express_delivery && (
                        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#e5d8ca] bg-white px-3 py-2.5 text-[#4c3525]">
                          <span>
                            <span className="block font-bold">Express delivery</span>
                            <span className="mt-0.5 block text-[11px] text-[#8b735e]">
                              Estimated: {deliverySettings.estimated_delivery}
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2">
                            <span className="text-xs font-bold">{formatCheckoutAmount(deliverySettings.express_charge)}</span>
                            <input
                              type="checkbox"
                              checked={expressDelivery}
                              onChange={(event) => setExpressDelivery(event.target.checked)}
                              disabled={submitting}
                              className="h-4 w-4 accent-[#ab440d]"
                            />
                          </span>
                        </label>
                      )}
                      <div className="flex justify-between text-[#725d4b]">
                        <span>Subtotal ({checkoutItems.length} {checkoutItems.length === 1 ? "item" : "items"})</span>
                        <span className="font-semibold text-[#351d0e]">{formatCheckoutAmount(subtotal)}</span>
                      </div>
                      {couponDiscount > 0 && (
                        <div className="flex justify-between font-semibold text-[#278044]">
                          <span>Coupon discount ({appliedCoupon.code})</span>
                          <span>−{formatCheckoutAmount(couponDiscount)}</span>
                        </div>
                      )}
                      {couponDiscount > 0 && (
                        <div className="flex justify-between text-[#725d4b]">
                          <span>Amount after discount</span>
                          <span className="font-semibold text-[#351d0e]">{formatCheckoutAmount(discountedSubtotal)}</span>
                        </div>
                      )}
                      {(!taxSettings || taxSettings.gst_enabled) && (
                        <div className="flex justify-between text-[#725d4b]">
                          <span className="flex items-center gap-1.5">
                            {taxSettings
                              ? `${taxSettings.tax_mode === "Tax Inclusive" ? "GST included" : "GST"} (${taxSettings.gst_rate}%)`
                              : "GST settings"}
                            <Info size={14} className="text-[#8b735e]" />
                          </span>
                          <span>{taxSettings ? formatCheckoutAmount(gstAmount) : taxSettingsLoading ? "Loading..." : "Unavailable"}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-[#725d4b]">
                        <span>
                          {form.fulfillment_type === "Pickup"
                            ? "Pickup Charges"
                            : deliveryDistanceKm == null
                              ? "Delivery charge"
                              : `Delivery (${deliveryDistanceKm.toFixed(2)} km × ₹${deliverySettings?.per_km_charge || 0}/km)`}
                        </span>
                        <span className="font-semibold text-[#351d0e]">
                          {form.fulfillment_type === "Pickup"
                            ? "None"
                            : deliveryDistanceKm == null
                              ? "Not calculated"
                              : qualifiesForFreeDelivery
                                ? "Free"
                                : formatCheckoutAmount(standardDeliveryCharge)}
                        </span>
                      </div>
                      {form.fulfillment_type === "Delivery" && (
                        <div className="space-y-2 rounded-xl border border-[#eee4d8] bg-[#fffdfa] p-3 text-xs text-[#725d4b]">
                          <div className="flex items-start gap-2">
                            <Store size={15} className="mt-0.5 shrink-0 text-[#ab440d]" />
                            <span>
                              <span className="block font-bold text-[#351d0e]">Shop location</span>
                              {deliverySettings?.store_latitude == null || deliverySettings?.store_longitude == null
                                ? "Shop coordinates are not configured."
                                : `${deliverySettings.store_latitude.toFixed(5)}, ${deliverySettings.store_longitude.toFixed(5)}`}
                            </span>
                          </div>
                          <div className="flex items-start gap-2">
                            <MapPin size={15} className="mt-0.5 shrink-0 text-[#ab440d]" />
                            <span>
                              <span className="block font-bold text-[#351d0e]">Customer delivery location</span>
                              {[form.street_address, form.city, form.district, form.state, form.zip_code]
                                .filter(Boolean).join(", ") || "Select or enter a delivery address."}
                              {deliveryCoordinates && (
                                <span className="mt-0.5 block">
                                  {deliveryCoordinates.latitude.toFixed(5)}, {deliveryCoordinates.longitude.toFixed(5)}
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2 border-t border-[#eee4d8] pt-2">
                            <span>Rate</span>
                            <span className="font-bold text-[#351d0e]">₹{deliverySettings?.per_km_charge || 0}/KM</span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span>Straight-line distance</span>
                            <span className="font-bold text-[#351d0e]">
                              {deliveryDistanceKm == null ? "Calculate to continue" : `${deliveryDistanceKm.toFixed(2)} KM`}
                            </span>
                          </div>
                        </div>
                      )}
                      {expressDeliveryCharge > 0 && (
                        <div className="flex justify-between text-[#725d4b]">
                          <span>Express delivery</span>
                          <span className="font-semibold text-[#351d0e]">{formatCheckoutAmount(expressDeliveryCharge)}</span>
                        </div>
                      )}
                      {form.fulfillment_type === "Delivery" && deliverySettings?.free_delivery_minimum > 0 && (
                        <div className="flex justify-between text-[#725d4b]">
                          <span>Free delivery from</span>
                          <span className="font-semibold text-[#351d0e]">
                            {formatCheckoutAmount(deliverySettings.free_delivery_minimum)}
                            {qualifiesForFreeDelivery ? " · Applied" : ""}
                          </span>
                        </div>
                      )}
                      {form.fulfillment_type === "Delivery" && deliverySettings?.free_delivery_distance_km > 0 && (
                        <div className="flex justify-between text-[#725d4b]">
                          <span>Free delivery within</span>
                          <span className="font-semibold text-[#351d0e]">
                            {deliverySettings.free_delivery_distance_km} km
                            {deliveryDistanceKm != null &&
                              deliveryDistanceKm <= deliverySettings.free_delivery_distance_km
                              ? " · Applied"
                              : ""}
                          </span>
                        </div>
                      )}
                      {form.fulfillment_type === "Delivery" && deliverySettings?.estimated_delivery && (
                        <div className="flex justify-between text-[#725d4b]">
                          <span>Estimated delivery</span>
                          <span className="font-semibold text-[#351d0e]">{deliverySettings.estimated_delivery}</span>
                        </div>
                      )}
                      {form.fulfillment_type === "Delivery" && deliverySettings?.delivery_area && (
                        <div className="flex justify-between text-[#725d4b]">
                          <span>Delivery service area</span>
                          <span className="font-semibold text-[#351d0e]">{deliverySettings.delivery_area}</span>
                        </div>
                      )}
                      {form.fulfillment_type === "Delivery" && !deliveryCoordinates && (
                        <p className="rounded-lg bg-[#fff7ef] px-3 py-2 text-[11px] leading-5 text-[#ab440d]">
                          {!deliverySettings
                            ? deliverySettingsLoading
                              ? "Loading delivery settings..."
                              : "Delivery settings are unavailable. Retry before checkout."
                            : deliverySettings.store_latitude == null
                              ? "Store coordinates are not set, so distance fees and range checks are unavailable."
                              : calculatingDelivery
                                ? "Calculating distance for this delivery address..."
                                : deliveryLocationError
                                  ? `${deliveryLocationError} Correct the address or use your current location.`
                                  : `Delivery distance and the ₹${deliverySettings.per_km_charge || 0}/KM charge will calculate automatically when the address is complete.`}
                        </p>
                      )}
                      {deliveryOutsideRange && (
                        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                          Delivery is available only within {deliverySettings.max_delivery_distance} km of our store.
                        </p>
                      )}
                      <div className="flex items-center justify-between rounded-xl bg-[#fff5eb] px-3.5 py-3 font-bold text-[#351d0e]">
                        <span className="font-serif text-base sm:text-lg">Total Amount</span>
                        <span className="text-lg font-extrabold text-[#ab440d] sm:text-xl">{taxSettings ? formatCheckoutAmount(total) : "Unavailable"}</span>
                      </div>
                    </div>
                    {taxSettingsError && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                        <p role="alert">Could not load current GST settings: {taxSettingsError}</p>
                        <button
                          type="button"
                          onClick={() => {
                            setTaxSettingsLoading(true);
                            setTaxSettingsError("");
                            setTaxSettingsLoadKey((key) => key + 1);
                          }}
                          className="rounded-md bg-white px-3 py-1.5 font-bold text-red-700 shadow-sm hover:bg-red-100"
                        >
                          Retry
                        </button>
                      </div>
                    )}
                    {deliverySettingsError && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                        <p role="alert">Could not load current delivery settings: {deliverySettingsError}</p>
                        <button
                          type="button"
                          onClick={() => {
                            setDeliverySettingsLoading(true);
                            setDeliverySettingsError("");
                            setDeliverySettingsLoadKey((key) => key + 1);
                          }}
                          className="rounded-md bg-white px-3 py-1.5 font-bold text-red-700 shadow-sm hover:bg-red-100"
                        >
                          Retry
                        </button>
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={submitting || !checkoutItems.length || !taxSettings || !deliverySettings ||
                        (form.fulfillment_type === "Delivery" && deliveryDistanceKm == null) || deliveryOutsideRange}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ab440d] to-[#ab440d] px-5 py-3.5 text-sm font-extrabold text-white shadow-[0_5px_12px_rgba(171, 68, 13,0.2)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <LockKeyhole size={16} />
                      {submitting ? "Processing..." : !deliverySettings
                        ? deliverySettingsLoading ? "Loading delivery settings..." : "Delivery settings unavailable"
                        : deliveryOutsideRange
                          ? "Outside delivery range"
                          : form.fulfillment_type === "Delivery" && deliveryDistanceKm == null
                            ? "Calculate delivery charge first"
                          : !taxSettings
                        ? taxSettingsLoading ? "Loading tax settings..." : "Tax settings unavailable"
                        : form.payment_method === "Cash"
                          ? `Place Order · ${formatCheckoutAmount(total)}`
                          : `Pay Securely · ${formatCheckoutAmount(total)}`}
                      <span aria-hidden="true">→</span>
                    </button>
                    <p className="mt-3 flex items-center justify-center gap-2 text-center text-[11px] text-[#725d4b]">
                      <ShieldCheck size={15} className="text-[#ab440d]" />
                      Secure Checkout <span className="text-[#d9c9b9]">|</span> Your information is safe with us.
                    </p>
                    <div className="mt-4 grid grid-cols-3 divide-x divide-[#f1e4d8] border-t border-[#eee4d8] pt-3 text-center">
                      {[
                        { Icon: ShieldCheck, title: "Safe & Secure", detail: "Payments" },
                        { Icon: RefreshCw, title: "Easy", detail: "Returns" },
                        { Icon: Headphones, title: "24/7", detail: "Support" },
                      ].map(({ Icon, title, detail }) => (
                        <div key={title} className="flex flex-col items-center gap-1 px-1 text-[10px] font-semibold leading-3 text-[#332820]">
                          <Icon size={22} className="text-[#ab440d]" />
                          <span>{title}</span>
                          <span>{detail}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              </aside>
            </form>

            </>
          )}
        </PageContainer>
      </main>
    </>
  );
};

export default Checkout;
