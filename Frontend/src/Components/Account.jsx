import { useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  Check,
  CheckCircle2,
  CalendarDays,
  ArrowRight,
  Bell,
  Heart,
  LayoutGrid,
  Building2,
  Eye,
  EyeOff,
  Home,
  KeyRound,
  LocateFixed,
  Layers,
  LoaderCircle,
  LogOut,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  Pencil,
  Plus,
  RefreshCw,
  ShoppingBag,
  Truck,
  Trash2,
  UserRound,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../api";
import { AuthContext } from "../PrivateRouter/AuthContext";
import { StoreContext } from "../PrivateRouter/StoreContext";
import { resolveMediaUrl } from "../utils/media";
import { INDIAN_STATES, INDIAN_UNION_TERRITORIES } from "../utils/indianStates";
import { getPasswordRequirementErrors, PASSWORD_REQUIREMENTS } from "../utils/passwordRequirements";
import PageContainer from "./CommenComponents/PageContainer";

const inputClass =
  "mt-1 w-full rounded-lg border border-[#ddd5cd] bg-white px-4 py-2.5 text-sm text-[#351d0e] outline-none transition placeholder:text-[#a99a8a] focus:border-primary focus:ring-4 focus:ring-orange-100";

const tabs = [
  { id: "overview", label: "My Account", icon: LayoutGrid },
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "addresses", label: "Addresses", icon: MapPin },
  { id: "orders", label: "Orders", icon: PackageCheck },
  { id: "wishlist", label: "Wishlist", icon: Heart },
  { id: "password", label: "Set Password", icon: KeyRound },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "logout", label: "Logout", icon: LogOut },
];

const accountHeroImage = "/images/pageheader.webp";
const MAX_BIRTH_DATE = new Date().toISOString().slice(0, 10);
const ORDER_FILTERS = [
  { label: "All", icon: LayoutGrid },
  { label: "Processing", icon: RefreshCw },
  { label: "Shipped", icon: Truck },
  { label: "Delivered", icon: CheckCircle2 },
  { label: "Cancelled", icon: XCircle },
];
function dateInputValue(value) {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

function formatAmount(value) {
  const amount = Number(value || 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

function formatShortDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function formatShippingDateTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Shipping time unavailable"
    : new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
}

function statusClass(status) {
  if (status === "Delivered") return "bg-emerald-50 text-emerald-700";
  if (status === "Cancelled") return "bg-red-50 text-red-700";
  if (status === "Out for Delivery") return "bg-cyan-50 text-cyan-700";
  if (status === "Shipping" || status === "Shipped") return "bg-amber-50 text-amber-700";
  if (status === "Packing") return "bg-indigo-50 text-indigo-700";
  if (status === "Order Placed") return "bg-blue-50 text-blue-700";
  return "bg-gray-50 text-gray-700";
}

function orderFilterGroup(status) {
  if (status === "Delivered" || status === "Cancelled") return status;
  if (status === "Shipping" || status === "Shipped" || status === "Out for Delivery") return "Shipped";
  return "Processing";
}

function Account() {
  const { user, updateUser, logout } = useContext(AuthContext);
  const { wishlist, toggleWishlist } = useContext(StoreContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const photoInputRef = useRef(null);
  const addressModalRef = useRef(null);
  const requestedTab = searchParams.get("tab");
  const activeTab = tabs.some(({ id }) => id === requestedTab) ? requestedTab : "overview";
  const [profile, setProfile] = useState({
    name: user?.name || user?.username || "",
    email: user?.email || "",
    phone: user?.phone || "",
    date_of_birth: dateInputValue(user?.date_of_birth),
    profile_image: user?.profile_image || "",
  });
  const [savedProfile, setSavedProfile] = useState({
    name: user?.name || user?.username || "",
    email: user?.email || "",
    phone: user?.phone || "",
    date_of_birth: dateInputValue(user?.date_of_birth),
    profile_image: user?.profile_image || "",
  });
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [selectedOrderFilter, setSelectedOrderFilter] = useState("All");
  const [profileLoading, setProfileLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [ordersError, setOrdersError] = useState("");
  const [addressesError, setAddressesError] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressLocating, setAddressLocating] = useState(false);
  const [addressActionId, setAddressActionId] = useState(null);
  const [accountDeleting, setAccountDeleting] = useState(false);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [addressFormError, setAddressFormError] = useState("");
  const [editingAddressId, setEditingAddressId] = useState(null);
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
  const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false });
  const [profileFormError, setProfileFormError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [reloadProfile, setReloadProfile] = useState(0);
  const [reloadOrders, setReloadOrders] = useState(0);
  const [reloadAddresses, setReloadAddresses] = useState(0);
  const userId = user?.id;
  const userProfileImage = user?.profile_image;
  const selectTab = (tab) => {
    const nextParams = new URLSearchParams(searchParams);
    if (tab === "overview") nextParams.delete("tab");
    else nextParams.set("tab", tab);
    setSearchParams(nextParams);
  };

  useEffect(() => {
    if (!addressFormOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    addressModalRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [addressFormOpen]);

  useEffect(() => {
    if (!addressFormOpen || addressSaving) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setAddressFormOpen(false);
        setAddressFormError("");
      }
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [addressFormOpen, addressSaving]);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setProfileLoading(true);
      setProfileError("");
      try {
        const { data } = await api.get("/users/me");
        if (active) {
          const nextProfile = {
            name: data.name || data.username || "",
            email: data.email || "",
            phone: data.phone || "",
            date_of_birth: dateInputValue(data.date_of_birth),
            profile_image: data.profile_image || userProfileImage || "",
          };
          setProfile(nextProfile);
          setSavedProfile(nextProfile);
        }
      } catch (error) {
        console.error("Could not load account profile:", error);
        if (active) {
          setProfileError(error.response?.data?.message || "Could not load your profile. Please try again.");
        }
      } finally {
        if (active) setProfileLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [userId, userProfileImage, reloadProfile]);

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      setOrdersLoading(true);
      setOrdersError("");
      try {
        const { data } = await api.get("/orders/mine");
        if (!Array.isArray(data)) throw new Error("The server returned an invalid order list.");
        if (active) setOrders(data);
      } catch (error) {
        console.error("Could not load account orders:", error);
        if (active) {
          setOrdersError(error.response?.data?.message || "Could not load your orders. Please try again.");
        }
      } finally {
        if (active) setOrdersLoading(false);
      }
    }

    loadOrders();
    return () => {
      active = false;
    };
  }, [user?.id, reloadOrders]);

  useEffect(() => {
    let active = true;

    async function loadAddresses() {
      setAddressesLoading(true);
      setAddressesError("");
      try {
        const { data } = await api.get("/users/me/addresses");
        if (!Array.isArray(data)) throw new Error("The server returned an invalid address list.");
        if (active) setAddresses(data);
      } catch (error) {
        console.error("Could not load account addresses:", error);
        if (active) {
          setAddressesError(error.response?.data?.message || "Could not load your saved addresses. Please try again.");
        }
      } finally {
        if (active) setAddressesLoading(false);
      }
    }

    loadAddresses();
    return () => {
      active = false;
    };
  }, [user?.id, reloadAddresses]);

  const visibleOrders = useMemo(() => orders.filter(
    (order) => selectedOrderFilter === "All" || orderFilterGroup(order.status) === selectedOrderFilter,
  ), [orders, selectedOrderFilter]);
  const orderCounts = useMemo(() => {
    const counts = {
      All: orders.length,
      Processing: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
    };
    orders.forEach((order) => {
      counts[orderFilterGroup(order.status)] += 1;
    });
    return counts;
  }, [orders]);

  async function saveProfile(event) {
    event.preventDefault();
    setProfileSaving(true);
    setProfileFormError("");
    try {
      const { data } = await api.put("/users/me", profile);
      const nextProfile = {
        name: data.user.name || data.user.username || "",
        email: data.user.email || "",
        phone: data.user.phone || "",
        date_of_birth: dateInputValue(data.user.date_of_birth),
        profile_image: data.user.profile_image || profile.profile_image || "",
      };
      setProfile(nextProfile);
      setSavedProfile(nextProfile);
      updateUser(data.user);
      toast.success("Profile updated.");
    } catch (error) {
      const message = error.response?.data?.message || "Could not update your profile.";
      setProfileFormError(message);
      toast.error(message);
    } finally {
      setProfileSaving(false);
    }
  }

  function cancelProfileChanges() {
    setProfile(savedProfile);
    setProfileFormError("");
  }

  async function useCurrentAddressLocation() {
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
      if (!response.ok) {
        throw new Error("Address lookup failed. Please enter your address manually.");
      }

      const result = await response.json();
      const address = result.address;
      if (!address) {
        throw new Error("Could not find an address for your current location.");
      }

      const city = address.city || address.town || address.village || address.municipality || address.suburb || "";
      const streetAddress = [
        address.house_number,
        address.road || address.pedestrian || address.footway,
        address.neighbourhood || address.suburb,
      ].filter(Boolean).join(", ");
      const matchedState = [...INDIAN_STATES, ...INDIAN_UNION_TERRITORIES]
        .find((state) => state.toLowerCase() === address.state?.toLowerCase()) || "";
      const locationFields = {
        street_address: (streetAddress || result.name || "").slice(0, 255),
        city,
        district: address.state_district || address.county || "",
        state: matchedState,
        country: address.country || "",
        zip_code: address.postcode || "",
      };
      if (!Object.values(locationFields).some(Boolean)) {
        throw new Error("Could not find delivery address details for your current location.");
      }

      setAddressDraft((current) => ({
        ...current,
        ...Object.fromEntries(Object.entries(locationFields).filter(([, value]) => value)),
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
  }

  function startNewAddress() {
    setEditingAddressId(null);
    setAddressFormError("");
    setAddressDraft({
      label: "Home",
      customer_name: profile.name || user?.name || user?.username || "",
      customer_phone: profile.phone || user?.phone || "",
      street_address: "",
      city: "",
      district: "",
      state: "",
      country: "India",
      zip_code: "",
      is_default: addresses.length === 0,
    });
    setAddressFormOpen(true);
  }

  function startEditAddress(address) {
    setEditingAddressId(address.id);
    setAddressFormError("");
    setAddressDraft({
      label: address.label || "Home",
      customer_name: address.customer_name || "",
      customer_phone: address.customer_phone || "",
      street_address: address.street_address || "",
      city: address.city || "",
      district: address.district || "",
      state: address.state || "",
      country: address.country || "India",
      zip_code: address.zip_code || "",
      is_default: Boolean(Number(address.is_default)),
    });
    setAddressFormOpen(true);
  }

  async function saveAddress(event) {
    event.preventDefault();
    setAddressSaving(true);
    setAddressFormError("");
    try {
      const request = editingAddressId
        ? api.put(`/users/me/addresses/${editingAddressId}`, addressDraft)
        : api.post("/users/me/addresses", addressDraft);
      await request;
      setAddressFormOpen(false);
      setEditingAddressId(null);
      setReloadAddresses((count) => count + 1);
      toast.success(editingAddressId ? "Address updated." : "Address saved.");
    } catch (error) {
      const message = error.response?.data?.message || "Could not save your address.";
      setAddressFormError(message);
      toast.error(message);
    } finally {
      setAddressSaving(false);
    }
  }

  async function makeDefaultAddress(id) {
    setAddressActionId(id);
    try {
      await api.put(`/users/me/addresses/${id}/default`);
      setReloadAddresses((count) => count + 1);
      toast.success("Default address updated.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update the default address.");
    } finally {
      setAddressActionId(null);
    }
  }

  async function deleteAddress(address) {
    if (!window.confirm(`Delete the ${address.label || "saved"} address?`)) return;
    setAddressActionId(address.id);
    try {
      await api.delete(`/users/me/addresses/${address.id}`);
      setReloadAddresses((count) => count + 1);
      toast.success("Address deleted.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not delete the address.");
    } finally {
      setAddressActionId(null);
    }
  }

  async function deleteAccount() {
    if (!window.confirm("Delete your account? You will be signed out and your account will become inactive.")) return;
    setAccountDeleting(true);
    try {
      await api.delete("/users/me");
      toast.success("Account deleted successfully.");
      logout();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not delete your account.");
    } finally {
      setAccountDeleting(false);
    }
  }

  async function uploadProfilePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Choose a JPG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Profile photo must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("image", file);
    setPhotoUploading(true);
    try {
      const { data } = await api.post("/uploads/profile-image", formData);
      updateUser(data.user);
      const nextProfile = {
        ...savedProfile,
        profile_image: data.user.profile_image || data.url || "",
      };
      setProfile((current) => ({
        ...current,
        profile_image: nextProfile.profile_image,
      }));
      setSavedProfile((current) => ({ ...current, profile_image: nextProfile.profile_image }));
      toast.success("Profile photo updated.");
    } catch (error) {
      console.error("Could not update account photo:", error);
      toast.error(error.response?.data?.message || "Could not update your profile photo.");
    } finally {
      setPhotoUploading(false);
      event.target.value = "";
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setPasswordError("");
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }
    if (getPasswordRequirementErrors(passwords.newPassword).length > 0) {
      setPasswordError("Meet all password requirements before continuing.");
      return;
    }

    setPasswordSaving(true);
    try {
      await api.put("/users/me/password", {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success("Password updated.");
    } catch (error) {
      const message = error.response?.data?.message || "Could not update your password.";
      setPasswordError(message);
      toast.error(message);
    } finally {
      setPasswordSaving(false);
    }
  }

  const displayName = profile.name || user?.name || user?.username || "there";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  const selectedOrderStatus = selectedOrder?.status || "Order Placed";
  const trackingStatusAliases = { "New Order": "Order Placed", New: "Order Placed", Processing: "Packing", Shipped: "Shipping" };
  const trackingSteps = ["Order Placed", "Packing", "Shipping", "Out for Delivery", "Delivered"];
  const selectedTrackingIndex = trackingSteps.indexOf(trackingStatusAliases[selectedOrderStatus] || selectedOrderStatus);
  const selectedOrderAddress = selectedOrder?.shipping_address && typeof selectedOrder.shipping_address === "object"
    ? selectedOrder.shipping_address
    : selectedOrder || {};
  const selectedAddressLines = [
    selectedOrderAddress.street_address || selectedOrderAddress.address ||
      (typeof selectedOrder?.shipping_address === "string" ? selectedOrder.shipping_address : ""),
    [selectedOrderAddress.city, selectedOrderAddress.district].filter(Boolean).join(", "),
    [selectedOrderAddress.state, selectedOrderAddress.zip_code].filter(Boolean).join(" "),
    selectedOrderAddress.country,
  ].filter(Boolean);

  return (
    <>
      <main className="min-h-[65vh] bg-[linear-gradient(180deg,#fffaf5_0%,#fff7ef_100%)] text-[#351d0e]">
        <PageContainer>
        <div className="grid gap-4 py-4 sm:py-5 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-5 lg:py-5">
          <aside className="h-fit overflow-hidden rounded-2xl border border-[#f1e7dd] bg-white p-3 shadow-[0_10px_30px_rgba(53,29,14,0.07)] sm:p-4 lg:sticky lg:top-28 lg:self-start">
            <div className="flex min-h-[98px] items-center gap-3 rounded-[20px] bg-gradient-to-br from-[#fff1e2] to-[#fffaf5] px-3 py-3">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#f5dfc8] text-lg font-bold text-[#ab440d] ring-2 ring-white shadow-sm">
                {profile.profile_image ? (
                  <img src={resolveMediaUrl(profile.profile_image)} alt="" className="h-full w-full object-cover" />
                ) : initials || <UserRound size={25} />}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-extrabold">{displayName}</span>
                <span className="mt-0.5 block truncate text-xs text-[#725d4b]">{profile.email || user?.email}</span>
              </span>
            </div>
            <nav aria-label="Account sections" role="tablist" className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-1">
              {tabs.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  id={`account-tab-${id}`}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  aria-controls={`account-panel-${id}`}
                  onClick={() => selectTab(id)}
                  className={`inline-flex min-h-11 w-full min-w-0 items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-[11px] font-bold transition sm:gap-3 sm:px-3 sm:text-sm ${
                    activeTab === id
                      ? "bg-gradient-to-r from-[#fff0df] to-[#ffead4] text-[#ab440d] shadow-sm ring-1 ring-inset ring-[#f6d2b2]"
                      : "text-[#5b4839] hover:bg-[#fffaf5]"
                  }`}
                >
                  <Icon size={18} className="shrink-0 text-[#ab440d]" />
                  <span className="min-w-0 break-words">{label}</span>
                  {id === "orders" && !ordersLoading && !ordersError && (
                    <span className="ml-auto shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] text-[#8b735e]">{orders.length}</span>
                  )}
                  {id === "notifications" && (
                    <span aria-label="Notifications" className="ml-auto h-2.5 w-2.5 shrink-0 rounded-full bg-[#ab440d]" />
                  )}
                </button>
              ))}
            </nav>
          </aside>

          <section
            id={`account-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`account-tab-${activeTab}`}
            className="min-h-[320px] rounded-[22px] border border-[#eee4d8] bg-white p-4 shadow-[0_12px_32px_rgba(53,29,14,0.07)] sm:p-5 lg:p-6"
          >
            {activeTab === "overview" && (
              <div className="space-y-4">
                <section className="relative min-h-[145px] overflow-hidden rounded-2xl bg-[#ab440d] p-5 text-white sm:p-6">
                  <img
                    src={accountHeroImage}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full object-cover object-center opacity-80"
                  />
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#fff3e3]/45 via-[#fff3e3]/30 to-[#fff3e3]/30" />
                  <div className="relative z-10 max-w-md">
                    <p className="text-sm font-semibold text-[#ab440d]">Welcome Back,</p>
                    <h2 className="mt-1 text-2xl font-extrabold text-[#351d0e] sm:text-3xl">{displayName} <span aria-hidden="true">👋</span></h2>
                    <p className="mt-2 text-xs leading-5 text-[#5f4b3b] sm:text-sm">
                      Manage your orders, addresses, and account settings all in one place.
                    </p>
                  </div>
                </section>

                <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                  {[
                    { label: "Total Orders", value: ordersLoading ? "—" : orders.length, icon: PackageCheck, tab: "orders" },
                    { label: "Wishlist Items", value: wishlist.length, icon: Heart, tab: "wishlist" },
                    { label: "Saved Addresses", value: addressesLoading ? "—" : addresses.length, icon: MapPin, tab: "addresses" },
                    { label: "Notifications", value: 0, icon: Bell, tab: "notifications" },
                  ].map(({ label, value, icon: Icon, tab }) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => selectTab(tab)}
                      className="flex min-h-[68px] min-w-0 items-center gap-2 rounded-xl border border-[#f0e5d9] bg-[#fffdfa] p-3 text-left shadow-[0_4px_12px_rgba(53,29,14,0.04)] transition hover:border-[#edc9a9] hover:bg-[#fff7ef]"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff0df] text-[#ab440d]"><Icon size={20} /></span>
                      <span className="min-w-0">
                        <strong className="block truncate text-base leading-tight text-[#351d0e]">{value}</strong>
                        <span className="mt-1 block truncate text-[10px] font-medium text-[#806d5d] sm:text-xs">{label}</span>
                      </span>
                    </button>
                  ))}
                </div>

                <section className="overflow-hidden rounded-2xl border border-[#eee4d8] bg-white">
                  <div className="flex items-center justify-between border-b border-[#f0e5d9] px-4 py-3">
                    <h3 className="text-base font-extrabold">Recent Orders</h3>
                    <button type="button" onClick={() => selectTab("orders")} className="text-xs font-bold text-[#ab440d] hover:underline">
                      View All <ArrowRight size={14} className="ml-1 inline" />
                    </button>
                  </div>
                  {ordersLoading ? (
                    <p className="px-4 py-6 text-sm text-[#806d5d]">Loading your orders...</p>
                  ) : ordersError ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-red-700">
                      <span>{ordersError}</span>
                      <button type="button" onClick={() => setReloadOrders((count) => count + 1)} className="font-bold underline">Try again</button>
                    </div>
                  ) : orders.length ? (
                    <div className="divide-y divide-[#f1e7dd]">
                      {orders.slice(0, 3).map((order) => {
                        const firstItem = Array.isArray(order.items) ? order.items[0] : null;
                        const orderNumber = order.order_id || `ORD${String(order.id).padStart(4, "0")}`;
                        const status = order.status || "Order Placed";
                        return (
                          <article key={orderNumber} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#fcf5ed]">
                              {firstItem?.image
                                ? <img src={resolveMediaUrl(firstItem.image)} alt="" className="h-full w-full object-contain p-1" />
                                : <PackageCheck size={22} className="text-[#ab440d]" />}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-[10px] font-extrabold text-[#ab440d]">{orderNumber}</p>
                              <h4 className="truncate text-xs font-bold text-[#351d0e]">{firstItem?.product_name || firstItem?.name || "Furniture order"}</h4>
                              <p className="mt-0.5 text-xs font-bold">{formatAmount(order.total_amount)}</p>
                              {(order.courier_name || order.tracking_number || order.shipped_at) && (
                                <p className="mt-1 truncate text-[10px] text-[#806d5d]">
                                  {order.courier_name ? `Courier: ${order.courier_name}` : ""}
                                  {order.courier_name && order.tracking_number ? " · " : ""}
                                  {order.tracking_number ? `Tracking: ${order.tracking_number}` : ""}
                                  {(order.courier_name || order.tracking_number) && order.shipped_at ? " · " : ""}
                                  {order.shipped_at ? `Shipped: ${formatShippingDateTime(order.shipped_at)}` : ""}
                                </p>
                              )}
                            </div>
                            <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
                              <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusClass(status)}`}>{status}</span>
                              <span className="hidden text-[10px] text-[#806d5d] sm:inline">{formatShortDate(order.created_at)}</span>
                              <button type="button" onClick={() => setSelectedOrder(order)} className="rounded-lg bg-[#ab440d] px-3 py-2 text-[10px] font-bold text-white transition hover:bg-[#ab440d]">
                                Track Order
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="px-4 py-7 text-center">
                      <p className="text-sm font-semibold">No orders yet</p>
                      <Link to="/shop" className="mt-2 inline-flex text-xs font-bold text-[#ab440d] hover:underline">Browse furniture</Link>
                    </div>
                  )}
                </section>
              </div>
            )}

            {activeTab === "profile" && (
              <>
                <div className="mb-6 flex items-center gap-3 border-b border-[#eee4d8] pb-4">
                  <UserRound size={35} className="shrink-0 text-[#ab440d]" />
                  <div>
                    <h2 className="text-2xl font-extrabold">Profile</h2>
                    <p className="mt-0.5 text-sm text-[#806d5d]">Update your personal information and keep your account details up to date.</p>
                  </div>
                </div>
                {profileError && (
                  <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <span>{profileError}</span>
                    <button type="button" onClick={() => setReloadProfile((count) => count + 1)} className="font-bold underline">Try again</button>
                  </div>
                )}
                {profileLoading ? (
                  <div className="flex items-center gap-2 py-8 text-sm text-[#806d5d]">
                    <LoaderCircle size={18} className="animate-spin" /> Loading your profile...
                  </div>
                ) : (
                  <form onSubmit={saveProfile}>
                    <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_205px]">
                      <div className="grid content-start gap-x-5 gap-y-4 sm:grid-cols-2">
                        <label className="block text-xs font-bold">
                          Full Name <span className="text-red-600">*</span>
                          <span className="relative block">
                            <UserRound size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#725d4b]" />
                            <input
                              className={`${inputClass} pl-10`}
                              type="text"
                              name="name"
                              value={profile.name}
                              onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))}
                              autoComplete="name"
                              minLength={2}
                              maxLength={120}
                              required
                            />
                          </span>
                        </label>
                        <label className="block text-xs font-bold">
                          Email Address <span className="text-red-600">*</span>
                          <span className="relative block">
                            <Mail size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#725d4b]" />
                            <input
                              className={`${inputClass} pl-10`}
                              type="email"
                              name="email"
                              value={profile.email}
                              onChange={(event) => setProfile((current) => ({ ...current, email: event.target.value }))}
                              autoComplete="email"
                              maxLength={191}
                              required
                            />
                          </span>
                        </label>
                        <label className="block text-xs font-bold">
                          Phone Number
                          <span className="relative block">
                            <Phone size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#725d4b]" />
                            <input
                              className={`${inputClass} pl-10`}
                              type="tel"
                              name="phone"
                              value={profile.phone}
                              onChange={(event) => setProfile((current) => ({ ...current, phone: event.target.value }))}
                              autoComplete="tel"
                              maxLength={32}
                            />
                          </span>
                        </label>
                        <label className="block text-xs font-bold">
                          Date of Birth
                          <span className="relative block">
                            <CalendarDays size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#725d4b]" />
                            <input
                              className={`${inputClass} pl-10`}
                              type="date"
                              name="date_of_birth"
                              value={profile.date_of_birth}
                              max={MAX_BIRTH_DATE}
                              onChange={(event) => setProfile((current) => ({ ...current, date_of_birth: event.target.value }))}
                            />
                          </span>
                        </label>
                      </div>

                      <div className="flex flex-col items-center justify-center gap-2 lg:border-l lg:border-[#f0dfce] lg:pl-5">
                        <div className="relative">
                          <span className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-2 border-[#ab440d] bg-[#f5dfc8] text-3xl font-bold text-[#ab440d] ring-4 ring-[#fff1e2]">
                            {profile.profile_image ? (
                              <img src={resolveMediaUrl(profile.profile_image)} alt={`${displayName}'s profile`} className="h-full w-full object-cover" />
                            ) : initials || <UserRound size={38} />}
                          </span>
                          <button
                            type="button"
                            onClick={() => photoInputRef.current?.click()}
                            disabled={photoUploading}
                            aria-label="Change profile photo"
                            className="absolute bottom-1 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-primary text-white shadow-sm transition hover:bg-primary-dark disabled:opacity-60"
                          >
                            {photoUploading ? <LoaderCircle size={15} className="animate-spin" /> : <Camera size={15} />}
                          </button>
                        </div>
                        <input
                          ref={photoInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={uploadProfilePhoto}
                          className="sr-only"
                          aria-label="Upload a profile photo"
                        />
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          disabled={photoUploading}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#edc9a9] px-4 py-2 text-xs font-bold text-[#5b3821] transition hover:bg-[#fff5eb] disabled:opacity-60"
                        >
                          <Upload size={14} />
                          {photoUploading ? "Uploading..." : "Change Photo"}
                        </button>
                        <p className="text-[10px] text-[#8b735e]">JPG, PNG or WebP up to 5 MB</p>
                      </div>
                    </div>

                    {profileFormError && <p role="alert" className="mt-4 text-sm text-red-700">{profileFormError}</p>}
                    <div className="mt-5 flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={profileSaving}
                        className="inline-flex min-w-32 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#ab440d] to-[#ab440d] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-105 disabled:cursor-wait disabled:opacity-60"
                      >
                        {profileSaving ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}
                        {profileSaving ? "Saving..." : "Save Changes"}
                      </button>
                      <button
                        type="button"
                        onClick={cancelProfileChanges}
                        disabled={profileSaving || photoUploading}
                        className="rounded-lg border border-[#edc9a9] px-5 py-2.5 text-xs font-bold text-[#5b3821] transition hover:bg-[#fff5eb] disabled:opacity-60"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}

            {activeTab === "password" && (
              <>
                <div className="mb-6 flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#fff0df] text-[#ab440d]">
                    <KeyRound size={21} />
                  </span>
                  <div>
                    <h2 className="text-xl font-bold">Set Password</h2>
                    <p className="text-sm text-[#806d5d]">Create a strong password to keep your account secure.</p>
                  </div>
                </div>
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(230px,0.85fr)]">
                  <form onSubmit={changePassword} className="space-y-4">
                    {[
                      { key: "currentPassword", label: "Current password", autoComplete: "current-password", visibilityKey: "current" },
                      { key: "newPassword", label: "New password", autoComplete: "new-password", visibilityKey: "new" },
                      { key: "confirmPassword", label: "Confirm new password", autoComplete: "new-password", visibilityKey: "confirm" },
                    ].map(({ key, label, autoComplete, visibilityKey }) => (
                      <label key={key} className="block text-sm font-semibold">
                        {label}
                        <span className="relative block">
                          <input
                            className={`${inputClass} pr-12`}
                            type={showPasswords[visibilityKey] ? "text" : "password"}
                            autoComplete={autoComplete}
                            minLength={key === "currentPassword" ? undefined : 8}
                            maxLength={key === "currentPassword" ? undefined : 72}
                            value={passwords[key]}
                            onChange={(event) => setPasswords((current) => ({ ...current, [key]: event.target.value }))}
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowPasswords((current) => ({
                              ...current,
                              [visibilityKey]: !current[visibilityKey],
                            }))}
                            aria-label={`${showPasswords[visibilityKey] ? "Hide" : "Show"} ${label.toLowerCase()}`}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b735e] hover:text-[#ab440d]"
                          >
                            {showPasswords[visibilityKey] ? <EyeOff size={17} /> : <Eye size={17} />}
                          </button>
                        </span>
                      </label>
                    ))}
                    {passwordError && <p role="alert" className="text-sm text-red-700">{passwordError}</p>}
                    <button
                      type="submit"
                      disabled={passwordSaving}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ab440d] to-[#ab440d] px-5 py-3 text-sm font-bold text-white transition hover:brightness-105 disabled:cursor-wait disabled:opacity-60"
                    >
                      {passwordSaving ? <LoaderCircle size={17} className="animate-spin" /> : <KeyRound size={17} />}
                      {passwordSaving ? "Updating..." : "Update password"}
                    </button>
                  </form>

                  <aside className="h-fit rounded-xl border border-[#f1e7dd] bg-[#fffaf5] p-4">
                    <h3 className="font-bold">Password requirements</h3>
                    <p className="mt-1 text-xs text-[#806d5d]">Your password must include:</p>
                    <ul className="mt-4 space-y-3">
                      {PASSWORD_REQUIREMENTS.map(({ label, test }) => {
                        const met = test(passwords.newPassword);
                        return (
                          <li key={label} className={`flex items-center gap-2 text-sm ${met ? "text-emerald-700" : "text-[#806d5d]"}`}>
                            <CheckCircle2 size={17} className={met ? "text-emerald-600" : "text-[#c8b9aa]"} />
                            {label}
                          </li>
                        );
                      })}
                    </ul>
                  </aside>
                </div>
              </>
            )}

            {activeTab === "orders" && (
              selectedOrder ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(null)}
                      className="inline-flex items-center gap-2 text-sm font-bold text-[#ab440d] hover:underline"
                    >
                      <ArrowRight size={16} className="rotate-180" /> Back to orders
                    </button>
                    <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${statusClass(selectedOrderStatus)}`}>{selectedOrderStatus}</span>
                  </div>

                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-extrabold">Order Details</h2>
                      <p className="mt-1 text-xs text-[#806d5d]">Order ID: {selectedOrder.order_id || `ORD${String(selectedOrder.id).padStart(4, "0")}`}</p>
                    </div>
                    <p className="text-xs text-[#806d5d]">Placed on {formatShortDate(selectedOrder.created_at)}</p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    {[
                      { label: "Placed on", value: formatShortDate(selectedOrder.created_at), icon: CalendarDays },
                      { label: "Payment", value: [selectedOrder.payment_method || "Payment not specified", selectedOrder.payment_status].filter(Boolean).join(" · "), icon: ShoppingBag },
                      { label: "Total Amount", value: formatAmount(selectedOrder.total_amount), icon: PackageCheck },
                    ].map(({ label, value, icon: Icon }) => (
                      <div key={label} className="flex items-center gap-3 rounded-xl border border-[#eee4d8] bg-[#fffdfa] p-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#fff0df] text-[#ab440d]"><Icon size={17} /></span>
                        <span className="min-w-0">
                          <span className="block text-[10px] text-[#806d5d]">{label}</span>
                          <strong className="mt-0.5 block truncate text-xs text-[#351d0e]">{value}</strong>
                        </span>
                      </div>
                    ))}
                  </div>

                  {selectedOrderStatus === "Cancelled" ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                      This order was cancelled{selectedOrder.cancellation_reason ? `: ${selectedOrder.cancellation_reason}` : "."}
                    </div>
                  ) : selectedTrackingIndex >= 0 ? (
                    <section className="rounded-xl border border-[#eee4d8] bg-white p-4">
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold">Order Tracking</h3>
                        <span className="text-xs font-bold text-[#ab440d]">Current: {selectedOrderStatus}</span>
                      </div>
                      <div className="relative">
                        <div aria-hidden="true" className="absolute left-[10%] right-[10%] top-3 h-0.5 bg-[#e5d8ca]">
                          <span className="block h-full bg-[#ab440d]" style={{ width: `${(selectedTrackingIndex / (trackingSteps.length - 1)) * 100}%` }} />
                        </div>
                        <ol className="relative grid grid-cols-5 gap-1">
                          {trackingSteps.map((step, index) => (
                            <li key={step} className="flex flex-col items-center gap-2 text-center">
                              <span className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold ${
                                index <= selectedTrackingIndex ? "border-[#ab440d] bg-[#ab440d] text-white" : "border-[#e5d8ca] bg-white text-[#9b8876]"
                              }`}>
                                {index < selectedTrackingIndex ? <Check size={12} /> : index + 1}
                              </span>
                              <span className={`text-[9px] leading-4 sm:text-[10px] ${index === selectedTrackingIndex ? "font-bold text-[#ab440d]" : "text-[#806d5d]"}`}>{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </section>
                  ) : (
                    <p className="rounded-xl border border-[#eee4d8] bg-[#fffdfa] p-4 text-sm text-[#806d5d]">Tracking information is not available for this order yet.</p>
                  )}

                  <section className="rounded-xl border border-[#eee4d8] p-4">
                    <h3 className="flex items-center gap-2 font-bold">
                      <Truck size={17} className="text-[#ab440d]" /> Shipment Details
                    </h3>
                    {selectedOrder.fulfillment_type === "Pickup" ? (
                      <p className="mt-3 text-sm text-[#806d5d]">Courier tracking does not apply to pickup orders.</p>
                    ) : (
                      <dl className="mt-3 grid gap-3 sm:grid-cols-3">
                        <div>
                          <dt className="text-xs text-[#806d5d]">Courier</dt>
                          <dd className="mt-1 break-words text-sm font-semibold">
                            {selectedOrder.courier_name || "Not assigned yet"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#806d5d]">Tracking ID</dt>
                          <dd className="mt-1 break-all text-sm font-semibold">
                            {selectedOrder.tracking_number || "Not available yet"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#806d5d]">Shipping time</dt>
                          <dd className="mt-1 text-sm font-semibold">
                            {selectedOrder.shipped_at
                              ? formatShippingDateTime(selectedOrder.shipped_at)
                              : "Not shipped yet"}
                          </dd>
                        </div>
                      </dl>
                    )}
                  </section>

                  <div className="grid gap-3 md:grid-cols-2">
                    <section className="rounded-xl border border-[#eee4d8] p-4">
                      <h3 className="flex items-center gap-2 font-bold"><UserRound size={17} className="text-[#ab440d]" /> Customer Details</h3>
                      <p className="mt-3 text-xs text-[#806d5d]">Name</p>
                      <p className="text-sm font-semibold">{selectedOrderAddress.customer_name || selectedOrder.customer_name || displayName}</p>
                      <p className="mt-2 text-xs text-[#806d5d]">Email</p>
                      <p className="break-all text-sm">{selectedOrderAddress.customer_email || selectedOrder.customer_email || profile.email}</p>
                      <p className="mt-2 text-xs text-[#806d5d]">Phone</p>
                      <p className="text-sm">{selectedOrderAddress.customer_phone || selectedOrder.customer_phone || profile.phone || "Not provided"}</p>
                    </section>
                    <section className="rounded-xl border border-[#eee4d8] p-4">
                      <h3 className="flex items-center gap-2 font-bold"><MapPin size={17} className="text-[#ab440d]" /> Delivery Address</h3>
                      {selectedOrder.fulfillment_type === "Pickup" ? (
                        <p className="mt-3 text-sm text-[#806d5d]">Pickup was selected for this order.</p>
                      ) : selectedAddressLines.length ? (
                        <address className="mt-3 space-y-1 text-sm not-italic leading-5 text-[#594333]">
                          {selectedAddressLines.map((line, index) => <p key={`${index}-${line}`}>{line}</p>)}
                        </address>
                      ) : (
                        <p className="mt-3 text-sm text-[#806d5d]">Delivery address is unavailable.</p>
                      )}
                    </section>
                  </div>

                  <section className="rounded-xl border border-[#eee4d8] p-4">
                    <h3 className="font-bold">Items ({Array.isArray(selectedOrder.items) ? selectedOrder.items.length : 0})</h3>
                    <div className="mt-3 divide-y divide-[#f0e8df]">
                      {(Array.isArray(selectedOrder.items) ? selectedOrder.items : []).map((item, index) => (
                        <article key={item.id || `${item.product_id || item.combo_id || item.product_name}-${index}`} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                          <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#fcf5ed]">
                            {item.image ? <img src={resolveMediaUrl(item.image)} alt="" className="h-full w-full object-contain p-1" /> : <PackageCheck size={20} className="text-[#ab440d]" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <strong className="block truncate text-xs">{item.product_name || item.name || "Furniture item"}</strong>
                            <span className="mt-1 block text-[10px] text-[#806d5d]">Qty {item.quantity} · {formatAmount(item.price)} each</span>
                          </span>
                          <strong className="shrink-0 text-xs">{formatAmount(item.total ?? Number(item.price || 0) * Number(item.quantity || 0))}</strong>
                        </article>
                      ))}
                    </div>
                  </section>
                </div>
              ) : (
                <>
                <div className="mb-6 flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#fff0df] text-[#ab440d]">
                    <PackageCheck size={21} />
                  </span>
                  <div>
                    <h2 className="text-xl font-bold">Your Orders</h2>
                    <p className="text-sm text-[#806d5d]">Check the status and summary of your recent orders.</p>
                    <span aria-hidden="true" className="mt-2 block h-[3px] w-24 rounded-full bg-[#ab440d]" />
                  </div>
                </div>
                <div role="tablist" aria-label="Filter orders" className="mb-5 flex flex-wrap items-center gap-2 border-b border-[#eee4d8] pb-2 sm:flex-nowrap sm:overflow-x-auto">
                  {ORDER_FILTERS.map(({ label, icon: Icon }) => (
                    <button
                      key={label}
                      type="button"
                      role="tab"
                      aria-selected={selectedOrderFilter === label}
                      onClick={() => setSelectedOrderFilter(label)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-1.5 py-2 text-[10px] font-bold transition xl:px-2.5 xl:py-2.5 xl:text-xs ${
                        selectedOrderFilter === label
                          ? "border-[#ab440d] bg-[#ab440d] text-white shadow-sm"
                          : "border-[#f1e7dd] bg-[#fff7ef] text-[#351d0e] shadow-[0_2px_5px_rgba(53,29,14,0.06)] hover:border-[#edc9a9] hover:bg-[#fff0df]"
                      }`}
                    >
                      <Icon size={14} className="shrink-0" />
                      <span>{label} ({orderCounts[label]})</span>
                    </button>
                  ))}
                  <span aria-hidden="true" className="hidden h-px min-w-4 flex-1 bg-[#ab440d] sm:block" />
                </div>
                {ordersLoading ? (
                  <div className="flex items-center gap-2 py-8 text-sm text-[#806d5d]">
                    <LoaderCircle size={18} className="animate-spin" /> Loading your orders...
                  </div>
                ) : ordersError ? (
                  <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <span>{ordersError}</span>
                    <button type="button" onClick={() => setReloadOrders((count) => count + 1)} className="font-bold underline">Try again</button>
                  </div>
                ) : orders.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#d9c4aa] px-5 py-12 text-center">
                    <ShoppingBag className="mx-auto text-[#ab440d]" size={34} />
                    <h3 className="mt-3 font-bold">No orders yet</h3>
                    <p className="mt-1 text-sm text-[#806d5d]">Your furniture orders will appear here.</p>
                    <Link to="/shop" className="mt-4 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white hover:bg-primary-dark">
                      Browse furniture
                    </Link>
                  </div>
                ) : visibleOrders.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#d9c4aa] px-5 py-10 text-center">
                    <PackageCheck className="mx-auto text-[#ab440d]" size={32} />
                    <h3 className="mt-3 font-bold">No {selectedOrderFilter.toLowerCase()} orders</h3>
                    <p className="mt-1 text-sm text-[#806d5d]">Choose another filter to see more of your orders.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2">
                    {visibleOrders.map((order) => {
                      const firstItem = Array.isArray(order.items) ? order.items[0] : null;
                      const status = order.status || "Order Placed";
                      const orderNumber = order.order_id || `ORD${String(order.id).padStart(4, "0")}`;
                      return (
                        <article
                          key={orderNumber}
                          className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-[#eee6dd] bg-white px-3 py-2.5 shadow-[0_4px_14px_rgba(53,29,14,0.04)] transition hover:border-[#edc9a9] hover:shadow-[0_8px_20px_rgba(53,29,14,0.07)] sm:flex-nowrap sm:gap-4"
                        >
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#eee7df] bg-[#fbf8f4] p-1.5">
                            {firstItem?.image ? (
                              <img
                                src={resolveMediaUrl(firstItem.image)}
                                alt={firstItem.product_name || firstItem.name || "Ordered furniture"}
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <PackageCheck size={25} className="text-[#ab440d]" />
                            )}
                          </div>
                          <div className="min-w-[140px] flex-1">
                            <span className="block truncate text-[10px] font-extrabold text-[#ab440d]">{orderNumber}</span>
                            <h3 className="mt-0.5 line-clamp-1 text-xs font-extrabold leading-snug text-[#351d0e] sm:text-sm">
                              {firstItem?.product_name || firstItem?.name || "Furniture order"}
                              {Number(firstItem?.quantity) > 1 ? ` × ${firstItem.quantity}` : ""}
                            </h3>
                            {Array.isArray(order.items) && order.items.length > 1 && (
                              <p className="mt-0.5 inline-flex max-w-full items-center gap-1 text-[10px] font-semibold leading-tight text-[#806d5d]">
                                <Layers size={14} className="shrink-0" />
                                <span className="min-w-0 truncate">+ {order.items.length - 1} more item(s)</span>
                              </p>
                            )}
                            {(order.courier_name || order.tracking_number || order.shipped_at) && (
                              <p className="mt-1 max-w-xl truncate text-[10px] font-medium text-[#806d5d]">
                                {order.courier_name ? `Courier: ${order.courier_name}` : ""}
                                {order.courier_name && order.tracking_number ? " · " : ""}
                                {order.tracking_number ? `Tracking: ${order.tracking_number}` : ""}
                                {(order.courier_name || order.tracking_number) && order.shipped_at ? " · " : ""}
                                {order.shipped_at ? `Shipped: ${formatShippingDateTime(order.shipped_at)}` : ""}
                              </p>
                            )}
                          </div>
                          <div className="flex w-full items-center justify-between gap-3 border-t border-[#eee4d8] pt-2 sm:w-auto sm:shrink-0 sm:border-0 sm:pt-0">
                            <div className="flex min-w-0 items-center gap-3 sm:gap-5">
                              <span className="hidden text-right sm:block">
                                <span className="block text-[9px] text-[#806d5d]">Total Amount</span>
                                <strong className="mt-0.5 block whitespace-nowrap text-xs text-[#351d0e]">{formatAmount(order.total_amount)}</strong>
                              </span>
                              <span className={`inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${statusClass(status)}`}>
                                <PackageCheck size={13} className="shrink-0" />
                                <span className="truncate">{status}</span>
                              </span>
                              <span className="hidden whitespace-nowrap text-[10px] text-[#806d5d] md:block">{formatShortDate(order.created_at)}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(order)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#edc9a9] px-3 py-2 text-[10px] font-bold text-[#ab440d] transition hover:bg-[#fff5eb]"
                            >
                              View Details <ArrowRight size={13} />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
                </>
              )
            )}

            {activeTab === "wishlist" && (
              <>
                <div className="mb-6 flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#fff0df] text-[#ab440d]">
                    <Heart size={21} />
                  </span>
                  <div>
                    <h2 className="text-xl font-bold">My Wishlist</h2>
                    <p className="text-sm text-[#806d5d]">{wishlist.length} saved {wishlist.length === 1 ? "item" : "items"}</p>
                  </div>
                </div>
                {wishlist.length ? (
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {wishlist.map((item) => {
                      const isCombo = item.item_type === "combo" || Boolean(item.combo_id);
                      const itemId = isCombo ? item.combo_id ?? item.id : item.product_id ?? item.productId ?? item.id;
                      const itemPath = itemId ? `/${isCombo ? "combo" : "products"}/${itemId}` : "/shop";
                      return (
                        <article key={`${isCombo ? "combo" : "product"}-${itemId || item.name}`} className="overflow-hidden rounded-2xl border border-[#eee4d8] bg-white shadow-sm">
                          <Link to={itemPath} className="block aspect-[4/3] bg-[#fcf8f2]">
                            {item.image ? (
                              <img src={resolveMediaUrl(item.image)} alt={item.name || "Saved furniture"} className="h-full w-full object-contain p-3" />
                            ) : (
                              <span className="flex h-full items-center justify-center text-[#ab440d]"><Heart size={30} /></span>
                            )}
                          </Link>
                          <div className="p-4">
                            <Link to={itemPath} className="line-clamp-2 min-h-10 text-sm font-bold text-[#351d0e] hover:text-[#ab440d]">
                              {item.name || "Saved furniture"}
                            </Link>
                            <p className="mt-2 text-sm font-bold text-[#ab440d]">{formatAmount(item.price)}</p>
                            <button
                              type="button"
                              onClick={() => toggleWishlist(item)}
                              className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-[#806d5d] hover:text-red-700"
                            >
                              <Trash2 size={14} /> Remove from wishlist
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-[#d9c4aa] px-5 py-12 text-center">
                    <Heart className="mx-auto text-[#ab440d]" size={34} />
                    <h3 className="mt-3 font-bold">Your wishlist is empty</h3>
                    <p className="mt-1 text-sm text-[#806d5d]">Save furniture you love and find it here later.</p>
                    <Link to="/shop" className="mt-4 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white hover:bg-primary-dark">
                      Explore furniture
                    </Link>
                  </div>
                )}
              </>
            )}

            {activeTab === "notifications" && (
              <>
                <div className="mb-6 flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#fff0df] text-[#ab440d]">
                    <Bell size={21} />
                  </span>
                  <div>
                    <h2 className="text-xl font-bold">Notifications</h2>
                    <p className="text-sm text-[#806d5d]">Stay up to date with your account and orders.</p>
                  </div>
                </div>
                <div className="rounded-2xl border border-dashed border-[#d9c4aa] px-5 py-12 text-center">
                  <Bell className="mx-auto text-[#ab440d]" size={32} />
                  <p className="mt-3 text-sm text-[#806d5d]">Your account notifications will appear here when available.</p>
                </div>
              </>
            )}

            {activeTab === "addresses" && (
              <>
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#fff0df] text-[#ab440d]">
                      <MapPin size={21} />
                    </span>
                    <div>
                      <h2 className="text-xl font-bold">Saved Addresses</h2>
                      <p className="text-sm text-[#806d5d]">Manage where your furniture orders are delivered.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={startNewAddress}
                    className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#ab440d] to-[#ab440d] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-105"
                  >
                    <Plus size={16} /> Add New Address
                  </button>
                </div>

                {addressFormOpen && (
                  <div
                    className="fixed inset-0 z-[120] flex items-center justify-center bg-[#21140d]/55 p-3 backdrop-blur-sm sm:p-6"
                    onClick={(event) => {
                      if (event.target === event.currentTarget && !addressSaving) {
                        setAddressFormOpen(false);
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
                            <h3 id="address-dialog-title" className="text-lg font-extrabold text-[#351d0e]">
                              {editingAddressId ? "Edit Address" : "Add New Address"}
                            </h3>
                            <p className="mt-0.5 text-xs text-[#806d5d]">Enter the delivery details for this address.</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setAddressFormOpen(false);
                            setAddressFormError("");
                          }}
                          disabled={addressSaving}
                          aria-label="Close address form"
                          className="rounded-lg p-2 text-[#806d5d] transition hover:bg-[#f5e9dd] hover:text-[#351d0e] disabled:opacity-50"
                        >
                          <X size={19} />
                        </button>
                      </div>

                      <form onSubmit={saveAddress} className="flex min-h-0 flex-1 flex-col">
                        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
                          <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                            <label className="block text-xs font-bold">
                              Address label
                              <input
                                className={inputClass}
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
                                className={inputClass}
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
                                className={inputClass}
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
                                  onClick={useCurrentAddressLocation}
                                  disabled={addressLocating || addressSaving}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-[#ab440d]/50 px-3 py-1.5 text-xs font-bold text-[#ab440d] transition hover:bg-[#fff7ef] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {addressLocating
                                    ? <LoaderCircle className="animate-spin" size={14} />
                                    : <LocateFixed size={14} />}
                                  {addressLocating ? "Finding..." : "Use current location"}
                                </button>
                              </div>
                              <input
                                id="address-street"
                                className={inputClass}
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
                                className={inputClass}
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
                                className={inputClass}
                                value={addressDraft.district}
                                maxLength={191}
                                onChange={(event) => setAddressDraft((current) => ({ ...current, district: event.target.value }))}
                                placeholder="e.g. Chennai"
                              />
                            </label>
                            <label className="block text-xs font-bold">
                              State
                              <select
                                className={inputClass}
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
                                className={inputClass}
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
                                className={inputClass}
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
                              setAddressFormOpen(false);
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

                {addressesError ? (
                  <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <span>{addressesError}</span>
                    <button type="button" onClick={() => setReloadAddresses((count) => count + 1)} className="font-bold underline">Try again</button>
                  </div>
                ) : addressesLoading ? (
                  <div className="flex items-center gap-2 py-8 text-sm text-[#806d5d]">
                    <LoaderCircle size={18} className="animate-spin" /> Loading your addresses...
                  </div>
                ) : addresses.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#d9c4aa] px-5 py-12 text-center">
                    <MapPin className="mx-auto text-[#ab440d]" size={34} />
                    <h3 className="mt-3 font-bold">No saved addresses yet</h3>
                    <p className="mx-auto mt-1 max-w-md text-sm text-[#806d5d]">
                      Add an address to save your delivery details for future orders.
                    </p>
                    <button
                      type="button"
                      onClick={startNewAddress}
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white hover:bg-primary-dark"
                    >
                      <Plus size={16} /> Add an address
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {addresses.map((address) => {
                      const AddressIcon = address.label?.toLowerCase() === "home" ? Home : Building2;
                      const isDefault = Boolean(Number(address.is_default));
                      return (
                        <article key={address.id} className="rounded-xl border border-[#eee4d8] p-4 transition hover:border-[#edc9a9]">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#fff0df] text-[#ab440d]">
                                <AddressIcon size={18} />
                              </span>
                              <div className="min-w-0">
                                <h3 className="truncate font-bold">{address.label || "Address"}</h3>
                                {isDefault && (
                                  <span className="mt-1 inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                    Default
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEditAddress(address)}
                                aria-label={`Edit ${address.label || "address"}`}
                                className="rounded-md p-2 text-[#806d5d] hover:bg-[#fff0df] hover:text-[#ab440d]"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteAddress(address)}
                                disabled={addressActionId === address.id}
                                aria-label={`Delete ${address.label || "address"}`}
                                className="rounded-md p-2 text-[#806d5d] hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                              >
                                {addressActionId === address.id ? <LoaderCircle size={15} className="animate-spin" /> : <Trash2 size={15} />}
                              </button>
                            </div>
                          </div>
                          <p className="mt-3 text-sm font-semibold">{address.customer_name}</p>
                          <p className="mt-1 text-sm leading-6 text-[#725d4b]">
                            {[address.street_address, address.city, address.district, address.state, address.zip_code, address.country]
                              .filter(Boolean).join(", ")}
                          </p>
                          <p className="mt-2 text-xs text-[#806d5d]">{address.customer_phone}</p>
                          {!isDefault && (
                            <button
                              type="button"
                              onClick={() => makeDefaultAddress(address.id)}
                              disabled={addressActionId === address.id}
                              className="mt-3 text-xs font-bold text-[#ab440d] hover:underline disabled:opacity-50"
                            >
                              Set as default
                            </button>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {activeTab === "logout" && (
              <div className="flex min-h-[300px] flex-col items-center justify-center py-8 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#fff0df] text-[#ab440d]">
                  <LogOut size={28} />
                </span>
                <h2 className="mt-5 text-2xl font-extrabold">Sign out of your account?</h2>
                <p className="mt-2 max-w-md text-sm leading-6 text-[#806d5d]">
                  You can sign back in anytime to view your profile, saved addresses, and orders.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={logout}
                    className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#ab440d] to-[#ab440d] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-105"
                  >
                    <LogOut size={16} /> Yes, Log Out
                  </button>
                  <button
                    type="button"
                    onClick={deleteAccount}
                    disabled={accountDeleting}
                    className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-5 py-3 text-sm font-bold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 size={16} /> {accountDeleting ? "Deleting..." : "Delete Account"}
                  </button>
                  <button
                    type="button"
                    onClick={() => selectTab("profile")}
                    className="rounded-lg border border-[#edc9a9] px-5 py-3 text-sm font-bold text-[#5b3821] transition hover:bg-[#fff5eb]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
        </PageContainer>
      </main>
    </>
  );
}

export default Account;
