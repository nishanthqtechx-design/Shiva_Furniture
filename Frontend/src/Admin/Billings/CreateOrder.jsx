import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FiPlus, FiMinus, FiTrash2, FiSave, FiUser, FiPhone, FiMail, FiPackage, FiSearch, FiCheckCircle, FiMapPin, FiTruck, FiArrowRight, FiArrowLeft, FiX, FiClock, FiChevronDown, FiCreditCard } from "react-icons/fi";
import { useNavigate, useOutletContext } from "react-router-dom";
import api from "../../api";
import { resolveMediaUrl } from "../../utils/media";
import { toast } from "react-hot-toast";

import { formatCurrency } from "../../utils/currency";
import { INDIAN_STATES, INDIAN_UNION_TERRITORIES } from "../../utils/indianStates";
import {
    getProductVariantPrice,
    getVariantIdentity,
    getVariantOptionLabel,
} from "../../utils/productVariants";
import "./CreateOrder.css";

const roundCurrency = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const INDIAN_STATE_OPTIONS = [
    ...INDIAN_STATES.map((state) => ({ value: state, label: state, group: "States" })),
    ...INDIAN_UNION_TERRITORIES.map((state) => ({ value: state, label: state, group: "Union territories" })),
];

function parseArray(value) {
    if (Array.isArray(value)) return value;
    if (typeof value !== "string" || !value) return [];
    try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function parseImageList(value) {
    if (Array.isArray(value)) return value;
    if (typeof value !== "string" || !value.trim()) return [];
    try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) return parsed;
        if (typeof parsed === "string") return [parsed];
    } catch {
        return [value.trim()];
    }
    return [];
}

function calculateOrderTotals(items, discountType, discountValue, gstRate) {
    const subtotal = roundCurrency(items.reduce((sum, item) => sum + Number(item.total || 0), 0));
    const discount = roundCurrency(Math.max(0, Number(discountValue) || 0));
    const rate = roundCurrency(Math.max(0, Number(gstRate) || 0));
    const discountAmount = discountType === "percentage"
        ? Math.min(subtotal, roundCurrency(subtotal * discount / 100))
        : Math.min(subtotal, roundCurrency(discount));
    const gstAmount = roundCurrency(subtotal * rate / 100);

    return {
        subtotal,
        discount_amount: discountAmount,
        gst_amount: gstAmount,
        total_amount: roundCurrency(subtotal + gstAmount - discountAmount),
    };
}

function MachDropdown({ value, options, onChange, ariaLabel }) {
    const [open, setOpen] = useState(false);
    const [openUpwards, setOpenUpwards] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        if (!open) return undefined;

        const closeDropdown = (event) => {
            if (!dropdownRef.current?.contains(event.target)) setOpen(false);
        };
        const closeOnEscape = (event) => {
            if (event.key === "Escape") setOpen(false);
        };

        document.addEventListener("mousedown", closeDropdown);
        document.addEventListener("keydown", closeOnEscape);
        return () => {
            document.removeEventListener("mousedown", closeDropdown);
            document.removeEventListener("keydown", closeOnEscape);
        };
    }, [open]);

    const chooseOption = (optionValue) => {
        onChange(optionValue);
        setOpen(false);
    };

    const toggleDropdown = () => {
        if (open) {
            setOpen(false);
            return;
        }

        const bounds = dropdownRef.current?.getBoundingClientRect();
        if (bounds) {
            let visibleTop = 0;
            let visibleBottom = window.innerHeight;
            let ancestor = dropdownRef.current?.parentElement;
            while (ancestor && ancestor !== document.body) {
                const overflowY = window.getComputedStyle(ancestor).overflowY;
                if (["auto", "scroll", "hidden", "clip"].includes(overflowY)) {
                    const ancestorBounds = ancestor.getBoundingClientRect();
                    visibleTop = Math.max(visibleTop, ancestorBounds.top);
                    visibleBottom = Math.min(visibleBottom, ancestorBounds.bottom);
                }
                ancestor = ancestor.parentElement;
            }

            const groupCount = new Set(options.map((option) => option.group).filter(Boolean)).size;
            const menuHeight = Math.min(256, options.length * 40 + groupCount * 24 + 12);
            const spaceBelow = Math.max(0, visibleBottom - bounds.bottom);
            const spaceAbove = Math.max(0, bounds.top - visibleTop);
            setOpenUpwards(spaceBelow < menuHeight + 6 && spaceAbove > spaceBelow);
        }
        setOpen(true);
    };

    return (
        <div ref={dropdownRef} className="relative">
            <button
                type="button"
                role="combobox"
                aria-label={ariaLabel}
                aria-expanded={open}
                aria-haspopup="listbox"
                onClick={toggleDropdown}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-sm outline-none transition hover:border-orange-300 focus:border-orange-400 focus:ring-4 focus:ring-orange-100/70"
            >
                <span>{value}</span>
                <FiChevronDown className={`ml-3 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} size={17} />
            </button>

            {open && (
                <div
                    role="listbox"
                    aria-label={ariaLabel}
                    className={`absolute left-0 right-0 z-50 max-h-64 overflow-y-auto rounded-xl border border-orange-100 bg-white p-1.5 shadow-[0_12px_30px_rgba(62,38,20,0.16)] ${
                        openUpwards ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]"
                    }`}
                >
                    {options.map((option, index) => {
                        const selected = option.value === value;
                        return (
                            <React.Fragment key={option.value}>
                                {option.group && (index === 0 || options[index - 1].group !== option.group) && (
                                    <p className="px-3 pb-1 pt-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                        {option.group}
                                    </p>
                                )}
                                <button
                                    type="button"
                                    role="option"
                                    aria-selected={selected}
                                    onClick={() => chooseOption(option.value)}
                                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition ${
                                        selected
                                            ? "bg-orange-50 font-bold text-orange-800"
                                            : "font-medium text-slate-600 hover:bg-orange-50/70 hover:text-orange-800"
                                    }`}
                                >
                                    <span>{option.label}</span>
                                    {selected && <FiCheckCircle className="shrink-0 text-orange-600" size={16} />}
                                </button>
                            </React.Fragment>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

const CreateOrder = () => {
    const navigate = useNavigate();
    const { shopProductSearch } = useOutletContext();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [createdOrderId, setCreatedOrderId] = useState("");
    const [categories, setCategories] = useState([]);
    const [combos, setCombos] = useState([]);
    const [catalogType, setCatalogType] = useState("product");
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [productSort, setProductSort] = useState("default");
    const [products, setProducts] = useState([]);
    const [selectedProductForVariant, setSelectedProductForVariant] = useState(null);
    const [selectedVariant, setSelectedVariant] = useState(null);
    const [selectedSize, setSelectedSize] = useState("");
    const [users, setUsers] = useState([]);
    const [userSearchTerm, setUserSearchTerm] = useState("");
    const [isGuest, setIsGuest] = useState(true);
    const [gstSettings, setGstSettings] = useState(null);
    const [gstSettingsError, setGstSettingsError] = useState("");
    const [gstSettingsReloadKey, setGstSettingsReloadKey] = useState(0);
    const [includeGst, setIncludeGst] = useState(true);

    const [formData, setFormData] = useState({
        user_id: "", // For future use if logged in admin has a user_id
        customer_name: "",
        customer_email: "",
        customer_phone: "",
        address: "", // legacy
        street_address: "",
        city: "",
        district: "",
        state: "",
        country: "India",
        zip_code: "",
        order_type: "Shop",
        payment_method: "Cash",
        status: "Delivered",
        items: [],
        discount_type: "percentage",
        discount_value: 0,
        gst_rate: 0,
        total_amount: 0,
        created_at: new Date().toISOString().slice(0, 16) // Default to current time for the datetime-local input
    });

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [prodRes, userRes, catRes] = await Promise.all([
                    api.get("/products", { params: { page: 1, limit: 100 } }),
                    api.get("/auth/users"),
                    api.get("/categories")
                ]);
                const firstPageProducts = Array.isArray(prodRes.data) ? prodRes.data : prodRes.data?.products;
                if (!Array.isArray(firstPageProducts) || !Array.isArray(userRes.data) || !Array.isArray(catRes.data)) {
                    throw new Error("The product, customer, or category response was invalid.");
                }
                const totalPages = Math.min(100, Math.max(1, Number(prodRes.data?.pagination?.totalPages) || 1));
                const remainingProductPages = totalPages > 1
                    ? await Promise.all(
                        Array.from({ length: totalPages - 1 }, (_, index) =>
                            api.get("/products", { params: { page: index + 2, limit: 100 } }),
                        ),
                    )
                    : [];
                const productList = [...firstPageProducts];
                remainingProductPages.forEach(({ data }) => {
                    const pageProducts = Array.isArray(data) ? data : data?.products;
                    if (!Array.isArray(pageProducts)) {
                        throw new Error("A product page response was invalid.");
                    }
                    productList.push(...pageProducts);
                });
                setProducts(productList);
                setUsers(userRes.data);
                setCategories(catRes.data);

                try {
                    const { data: comboData } = await api.get("/combos", {
                        params: { page: 1, limit: 100, status: "Active" }
                    });
                    if (!Array.isArray(comboData?.combos)) {
                        throw new Error("The combos response did not contain a combo list.");
                    }
                    setCombos(comboData.combos);
                } catch (error) {
                    console.error("Error fetching combos:", error);
                    toast.error(error.response?.data?.message || "Failed to load combos");
                }
            } catch (error) {
                console.error("Error fetching data:", error);
                toast.error("Failed to load initial data");
            }
        };
        fetchData();
    }, []);

    useEffect(() => {
        let cancelled = false;
        api.get("/settings/gst").then(({ data }) => {
            const rate = Number(data?.gst_rate);
            if (typeof data?.gst_enabled !== "boolean" || !Number.isFinite(rate) || rate < 0 || rate > 100) {
                throw new Error("The GST settings response was invalid.");
            }
            if (cancelled) return;
            setGstSettings({ gst_enabled: data.gst_enabled, gst_rate: rate });
            setIncludeGst(data.gst_enabled);
            setFormData((previous) => {
                const gstRate = data.gst_enabled ? rate : 0;
                return {
                    ...previous,
                    gst_rate: gstRate,
                    ...calculateOrderTotals(previous.items, previous.discount_type, previous.discount_value, gstRate),
                };
            });
        }).catch((error) => {
            if (cancelled) return;
            const message = error.response?.data?.message || error.message || "Unable to load GST settings.";
            setGstSettingsError(message);
            toast.error(`Unable to load GST settings: ${message}`);
        });
        return () => { cancelled = true; };
    }, [gstSettingsReloadKey]);

    const getProductVariants = (product) => {
        if (!product) return [];
        if (Array.isArray(product.variants)) return product.variants;
        if (typeof product.variants === "string") {
            try {
                const parsed = JSON.parse(product.variants);
                return Array.isArray(parsed) ? parsed : [];
            } catch {
                return [];
            }
        }
        return [];
    };

    const getProductImage = (product, variant = getProductVariants(product)[0]) => {
        const variantImage = parseImageList(variant?.images)[0] || parseImageList(variant?.image)[0];
        if (variantImage) return variantImage;
        const productImages = parseImageList(product?.images);
        const mainImageIndex = Number(product?.main_image_index) || 0;
        return productImages[mainImageIndex] || productImages[0] || parseImageList(product?.image)[0] || "";
    };

    const resolveImageUrl = (image) => {
        const imageUrl = parseImageList(image)[0];
        if (!imageUrl) return "";
        return resolveMediaUrl(imageUrl);
    };

    const getDefaultSize = (variant) => {
        const stockSizes = Object.entries(variant?.sizesStock || {})
            .find(([, stock]) => parseInt(stock, 10) > 0);
        return stockSizes?.[0] || variant?.size || variant?.selectedSizes?.[0] || "Free Size";
    };

    const handleProductClick = (product) => {
        const firstVariant = getProductVariants(product)[0] || {
            color: "#ab440d",
            colorName: "Standard",
            images: [],
            sizesStock: {}
        };
        setSelectedProductForVariant(product);
        setSelectedVariant(firstVariant);
        setSelectedSize(getDefaultSize(firstVariant));
    };

    const confirmAddItem = () => {
        if (!selectedVariant || !selectedSize) {
            toast.error("Please select color and size");
            return;
        }

        const product = selectedProductForVariant;
        const colorName = getVariantIdentity(selectedVariant);

        // Check if same product with same variant already in cart
        const existingItemIndex = formData.items.findIndex(item =>
            item.product_id === product.id &&
            item.variant_color === colorName &&
            item.variant_size === selectedSize
        );

        const price = getProductVariantPrice(product, selectedVariant);
        let updatedItems = [...formData.items];

        if (existingItemIndex > -1) {
            updatedItems[existingItemIndex].quantity += 1;
            updatedItems[existingItemIndex].total = updatedItems[existingItemIndex].price * updatedItems[existingItemIndex].quantity;
            toast.success("Increased quantity for item in cart");
        } else {
            const newItem = {
                product_id: product.id,
                name: product.name,
                price: price,
                quantity: 1,
                total: price,
                variant_color: colorName,
                variant_size: selectedSize,
                image: resolveImageUrl(getProductImage(product, selectedVariant))
            };
            updatedItems.push(newItem);
        }

        updateTotal(updatedItems);

        setSelectedProductForVariant(null);
    };

    const handleComboClick = (combo) => {
        const existingItemIndex = formData.items.findIndex(
            (item) => Number(item.combo_id) === Number(combo.id),
        );
        const price = Number(combo.offer_price ?? combo.selling_price ?? combo.price ?? 0);
        const updatedItems = [...formData.items];

        if (existingItemIndex > -1) {
            updatedItems[existingItemIndex].quantity += 1;
            updatedItems[existingItemIndex].total =
                updatedItems[existingItemIndex].price * updatedItems[existingItemIndex].quantity;
        } else {
            const images = parseArray(combo.images);
            const image = images[Number(combo.main_image_index) || 0] || images[0] || combo.image;
            updatedItems.push({
                combo_id: combo.id,
                combo_items: parseArray(combo.combo_items),
                name: combo.name,
                price,
                quantity: 1,
                total: price,
                image: resolveImageUrl(image),
            });
        }

        updateTotal(updatedItems);
    };

    const handleComboQuantityChange = (comboId, amount) => {
        const updatedItems = [...formData.items];
        const itemIndex = updatedItems.findIndex(
            (item) => Number(item.combo_id) === Number(comboId),
        );
        if (itemIndex < 0) return;

        const item = updatedItems[itemIndex];
        if (amount < 0 && item.quantity <= 1) {
            updatedItems.splice(itemIndex, 1);
        } else {
            item.quantity += amount;
            item.total = item.price * item.quantity;
        }
        updateTotal(updatedItems);
    };

    const handleRemoveItem = (index) => {
        const updatedItems = formData.items.filter((_, i) => i !== index);
        updateTotal(updatedItems);
    };

    const handleQuantityChange = (index, qty) => {
        const updatedItems = [...formData.items];
        updatedItems[index].quantity = parseInt(qty) || 1;
        updatedItems[index].total = updatedItems[index].price * updatedItems[index].quantity;
        updateTotal(updatedItems);
    };

    const handleProductQuantityChange = (productId, amount) => {
        const updatedItems = [...formData.items];
        const productItemIndexes = updatedItems
            .map((item, index) => item.product_id === productId ? index : -1)
            .filter(index => index !== -1);
        const itemIndex = productItemIndexes[productItemIndexes.length - 1];

        if (itemIndex === undefined) return;

        const item = updatedItems[itemIndex];
        if (amount < 0 && item.quantity <= 1) {
            updatedItems.splice(itemIndex, 1);
        } else {
            item.quantity += amount;
            item.total = item.price * item.quantity;
        }

        updateTotal(updatedItems);
    };

    const gstAvailable = gstSettings?.gst_enabled === true;
    const gstEnabled = gstAvailable && includeGst;
    const gstRate = gstEnabled ? Number(formData.gst_rate) : 0;
    const updatePricing = (changes) => {
        setFormData((previous) => {
            const next = { ...previous, ...changes };
            return {
                ...next,
                ...calculateOrderTotals(next.items, next.discount_type, next.discount_value, gstEnabled ? Number(next.gst_rate) : 0),
            };
        });
    };

    const setOrderGstIncluded = (included) => {
        setIncludeGst(included);
        setFormData((previous) => ({
            ...previous,
            ...calculateOrderTotals(
                previous.items,
                previous.discount_type,
                previous.discount_value,
                gstAvailable && included ? Number(previous.gst_rate) : 0,
            ),
        }));
    };

    const updateTotal = (items) => updatePricing({ items });
    const orderTotals = calculateOrderTotals(
        formData.items,
        formData.discount_type,
        formData.discount_value,
        gstRate,
    );
    const hasProductItems = formData.items.some((item) => item.product_id != null);
    const hasComboItems = formData.items.some((item) => item.combo_id != null);
    const orderComposition = hasProductItems && hasComboItems
        ? "Mixed"
        : hasComboItems
            ? "Combo"
            : hasProductItems
                ? "Single"
                : "Select items";
    const discountValue = Number(formData.discount_value);
    const pricingError = !Number.isFinite(discountValue) || discountValue < 0
        ? "Enter a valid discount."
        : formData.discount_type === "percentage" && discountValue > 100
            ? "Percentage discount cannot exceed 100%."
            : formData.discount_type === "fixed" && discountValue > orderTotals.subtotal
                ? "Fixed discount cannot exceed the subtotal."
                : gstEnabled && (!Number.isFinite(gstRate) || gstRate < 0 || gstRate > 100)
                    ? "GST rate must be between 0% and 100%."
                    : "";

    const handleSubmit = async (e) => {
        e.preventDefault();
        const { customer_name, customer_phone, street_address, city, state, zip_code } = formData;

        if (!gstSettings) {
            toast.error(gstSettingsError || "GST settings are still loading.");
            return;
        }
        if (pricingError) {
            toast.error(pricingError);
            return;
        }
        if (!customer_name || !customer_phone || !street_address || !city || !state || !zip_code) {
            toast.error("Please fill all mandatory fields (Name, Phone, Street, City, State, and Zip Code)");
            return;
        }

        setLoading(true);
        try {
            const response = await api.post("/orders", {
                ...formData,
                ...orderTotals,
                gst_rate: gstRate,
                order_type: "Shop",
            });
            const orderId = response.data?.order_id;
            if (!orderId) {
                console.error("Order creation response did not include an order ID:", response.data);
                toast.error("Order was saved, but its ID was not returned. Check Billing.");
                setTimeout(() => navigate("/admin/orders/billing"), 4000);
                return;
            }
            setCreatedOrderId(orderId);
            toast.success(`Order ${orderId} created successfully!`);
            setTimeout(() => navigate("/admin/orders/billing"), 4000);
        } catch (error) {
            console.error("Order Creation Error:", error);
            toast.error(error.response?.data?.message || "Failed to create order.");
        } finally {
            setLoading(false);
        }
    };

    const filteredProducts = products.filter(p => {
        const searchTerm = shopProductSearch.trim().toLowerCase();
        const matchesSearch = String(p.name || "").toLowerCase().includes(searchTerm) ||
            p.product_code?.toLowerCase().includes(searchTerm);
        const matchesCategory = !selectedCategory ||
            String(p.category || "").trim().toLowerCase() === String(selectedCategory.name || "").trim().toLowerCase();
        return matchesSearch && matchesCategory && p.product_type !== "Combo Product";
    }).sort((a, b) => {
        if (productSort === "name") {
            return String(a.name || "").localeCompare(String(b.name || ""));
        }
        if (productSort === "price-asc" || productSort === "price-desc") {
            const priceA = Number(a.selling_price ?? a.offer_price ?? a.price ?? 0);
            const priceB = Number(b.selling_price ?? b.offer_price ?? b.price ?? 0);
            return productSort === "price-asc" ? priceA - priceB : priceB - priceA;
        }
        return 0;
    });
    const filteredCombos = combos.filter((combo) =>
        String(combo.status || "").toLowerCase() === "active" &&
        Number(combo.total_stock || 0) > 0 &&
        (
            String(combo.name || "").toLowerCase().includes(shopProductSearch.trim().toLowerCase()) ||
            String(combo.combo_code || "").toLowerCase().includes(shopProductSearch.trim().toLowerCase())
        )
    );

    const filteredUsers = users.filter(u =>
        u.name?.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
        u.username?.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
        u.phone?.includes(userSearchTerm) ||
        u.email?.toLowerCase().includes(userSearchTerm.toLowerCase())
    );

    const handleSelectUser = (user) => {
        setFormData(prev => ({
            ...prev,
            user_id: user.user_id || user.id,
            customer_name: user.name || user.username || "",
            customer_email: user.email || "",
            customer_phone: user.phone || "",
            street_address: user.street_address || "",
            city: user.city || "",
            district: user.district || "",
            state: user.state || "",
            country: user.country || "India",
            zip_code: user.zip_code || ""
        }));
        setUserSearchTerm(user.name || user.username || "");
        setIsGuest(false);
    };

    return (
        <div className="create-order-page flex h-full min-h-0 flex-col gap-4 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700">
            <header className="create-order-stepper">
                <div className="create-order-stepper-copy">
                    <span><FiPackage size={14} /> SHOP CHECKOUT</span>
                    <h1>Build a shop order</h1>
                    <p>Select products, confirm the totals, and complete customer details.</p>
                </div>
                <div className="create-order-steps" aria-label="Order creation progress">
                    <div className={step === 1 ? "is-current" : "is-complete"}>
                        <span>{step > 1 ? <FiCheckCircle size={15} /> : "01"}</span>
                        <div><small>STEP ONE</small><strong>Choose items</strong></div>
                    </div>
                    <i />
                    <div className={step === 2 ? "is-current" : ""}>
                        <span>02</span>
                        <div><small>STEP TWO</small><strong>Customer details</strong></div>
                    </div>
                    {step === 2 && (
                        <button type="button" onClick={() => setStep(1)} className="create-order-back">
                            <FiArrowLeft size={14} /> Edit items
                        </button>
                    )}
                </div>
            </header>

            <div className="create-order-layout grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto lg:grid-cols-[minmax(8rem,0.55fr)_minmax(0,2.45fr)_minmax(17rem,1.2fr)] lg:overflow-hidden">
                {step === 1 && catalogType === "product" && (
                    <aside className="create-order-categories min-h-0 overflow-y-auto rounded-xl border border-gray-200 bg-white p-4 shadow-sm lg:col-start-1 lg:row-start-1">
                        <h2 className="text-sm font-black uppercase tracking-widest text-slate-700">Categories</h2>
                        <nav className="mt-3 flex flex-col gap-1">
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedCategory(null);
                                    setSelectedProductForVariant(null);
                                }}
                                aria-pressed={!selectedCategory}
                                className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-semibold transition ${!selectedCategory ? "bg-orange-100 text-primary-dark" : "text-slate-600 hover:bg-orange-50 hover:text-primary-dark"}`}
                            >
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-orange-50 text-primary-dark">
                                    <FiPackage size={16} />
                                </span>
                                All Categories
                            </button>
                            {categories.map(category => (
                                <button
                                    key={category.id}
                                    type="button"
                                    onClick={() => {
                                        setSelectedCategory(category);
                                        setSelectedProductForVariant(null);
                                    }}
                                    aria-pressed={selectedCategory?.id === category.id}
                                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-semibold transition ${selectedCategory?.id === category.id ? "bg-orange-100 text-primary-dark" : "text-slate-600 hover:bg-orange-50 hover:text-primary-dark"}`}
                                >
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-orange-50 text-primary-dark">
                                        {category.images?.[0] ? (
                                            <img src={resolveImageUrl(category.images[0])} alt="" className="h-full w-full object-cover" />
                                        ) : (
                                            <FiPackage size={16} />
                                        )}
                                    </span>
                                    <span className="line-clamp-2 min-w-0">{category.name}</span>
                                </button>
                            ))}
                        </nav>
                    </aside>
                )}

                <div className={`create-order-catalog min-h-0 space-y-4 overflow-y-auto lg:row-start-1 lg:overflow-y-auto ${step === 1 ? (catalogType === "product" ? "lg:col-start-2" : "lg:col-start-1 lg:col-span-2") : "lg:col-start-1 lg:col-span-2"}`}>
                    {step === 1 ? (
                        /* Step 1: Product Selection */
                        <div className="create-order-product-panel space-y-5 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 lg:p-5">
                            <div className="space-y-5">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <h2 className="text-sm font-black text-slate-700">
                                            {catalogType === "product" ? "Products" : "Combos"}
                                        </h2>
                                        <div className="inline-flex rounded-lg bg-slate-100 p-1">
                                            {[
                                                { value: "product", label: "Single Products" },
                                                { value: "combo", label: "Combos" },
                                            ].map(({ value, label }) => (
                                                <button
                                                    key={value}
                                                    type="button"
                                                    onClick={() => setCatalogType(value)}
                                                    aria-pressed={catalogType === value}
                                                    className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                                                        catalogType === value
                                                            ? "bg-white text-primary-dark shadow-sm"
                                                            : "text-slate-500 hover:text-slate-800"
                                                    }`}
                                                >
                                                    {label}
                                                </button>
                                            ))}
                                        </div>
                                        <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-primary-dark">
                                            Order Type: {orderComposition}
                                        </span>
                                    </div>
                                    {catalogType === "product" && (
                                        <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                                            Sort
                                            <select
                                                value={productSort}
                                                onChange={(event) => setProductSort(event.target.value)}
                                                className="rounded-lg border border-gray-200 bg-white px-2 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-primary"
                                                aria-label="Sort products"
                                            >
                                                <option value="default">Default</option>
                                                <option value="name">Name A-Z</option>
                                                <option value="price-asc">Price: Low to High</option>
                                                <option value="price-desc">Price: High to Low</option>
                                            </select>
                                        </label>
                                    )}
                                </div>
                                {catalogType === "product" ? (filteredProducts.length > 0 ? (
                                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                                        {filteredProducts.map((product, index) => {
                                            const productImage = getProductImage(product);
                                            const variants = getProductVariants(product);
                                            const price = getProductVariantPrice(product, variants[0] || null);
                                            const isActive = String(product.status || "").toLowerCase() === "active";
                                            const hasStock = Number(product.total_stock || product.available_stock || product.stock || 0) > 0;
                                            const isAvailable = isActive && hasStock;
                                            const unavailableLabel = !isActive
                                                ? product.status || "Unavailable"
                                                : "Out of stock";
                                            const productQuantity = formData.items
                                                .filter(item => item.product_id === product.id)
                                                .reduce((total, item) => total + item.quantity, 0);
                                            return (
                                                <div
                                                    key={product.id}
                                                    className="create-order-item-card overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => handleProductClick(product)}
                                                        disabled={!isAvailable}
                                                        aria-label={`Choose options for ${product.name}`}
                                                        className={`block w-full text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary disabled:cursor-not-allowed ${isAvailable ? "" : "opacity-70"}`}
                                                    >
                                                        <div className="relative aspect-[4/3] bg-gray-50">
                                                            {productImage ? (
                                                                <img
                                                                    src={resolveImageUrl(productImage)}
                                                                    alt={product.name}
                                                                    className="h-full w-full object-cover"
                                                                    loading={index < 10 ? "eager" : "lazy"}
                                                                    fetchPriority={index < 5 ? "high" : "auto"}
                                                                    decoding="async"
                                                                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                                                                />
                                                            ) : (
                                                                <div className="flex h-full items-center justify-center text-gray-300">
                                                                    <FiPackage size={28} />
                                                                </div>
                                                            )}
                                                            {!isAvailable && (
                                                                <span className="absolute left-2 top-2 rounded-full bg-slate-800/85 px-2 py-1 text-[9px] font-bold text-white">
                                                                    {unavailableLabel}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="px-2.5 pt-2">
                                                            <p className="line-clamp-2 min-h-8 text-xs font-bold leading-4 text-slate-800">{product.name}</p>
                                                            {product.product_code && (
                                                                <p className="truncate text-[9px] font-semibold text-gray-400">{product.product_code}</p>
                                                            )}
                                                        </div>
                                                    </button>
                                                    <div className="flex min-h-9 items-center justify-between gap-1 px-2.5 pb-2">
                                                        <span className="whitespace-nowrap text-[10px] font-black text-primary-dark sm:text-xs">{formatCurrency(price, { compact: false })}</span>
                                                        {productQuantity === 0 ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleProductClick(product)}
                                                                disabled={!isAvailable}
                                                                aria-label={`Add ${product.name}`}
                                                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:bg-gray-300"
                                                            >
                                                                <FiPlus size={15} />
                                                            </button>
                                                        ) : (
                                                            <div className="flex shrink-0 items-center gap-1 rounded-full bg-orange-50 p-0.5 text-primary-dark">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleProductQuantityChange(product.id, -1)}
                                                                    aria-label={`Decrease ${product.name} quantity`}
                                                                    className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-orange-100"
                                                                >
                                                                    <FiMinus size={12} />
                                                                </button>
                                                                <span className="min-w-4 text-center text-xs font-black">{productQuantity}</span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleProductQuantityChange(product.id, 1)}
                                                                    aria-label={`Increase ${product.name} quantity`}
                                                                    className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-orange-100"
                                                                >
                                                                    <FiPlus size={12} />
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <p className="rounded-xl border border-dashed border-gray-200 p-8 text-center text-sm font-medium text-gray-400">
                                        No available products match your filters.
                                    </p>
                                )) : filteredCombos.length > 0 ? (
                                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                                        {filteredCombos.map((combo) => {
                                            const images = parseArray(combo.images);
                                            const image = images[Number(combo.main_image_index) || 0] || images[0] || combo.image;
                                            const price = Number(combo.offer_price ?? combo.selling_price ?? combo.price ?? 0);
                                            const quantity = formData.items
                                                .filter((item) => Number(item.combo_id) === Number(combo.id))
                                                .reduce((total, item) => total + item.quantity, 0);
                                            return (
                                                <div
                                                    key={combo.id}
                                                    className="create-order-item-card create-order-combo-card overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => handleComboClick(combo)}
                                                        aria-label={`Add combo ${combo.name}`}
                                                        className="block w-full text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
                                                    >
                                                        <div className="aspect-[4/3] bg-gray-50">
                                                            {image ? (
                                                                <img
                                                                    src={resolveImageUrl(image)}
                                                                    alt={combo.name}
                                                                    className="h-full w-full object-cover"
                                                                    onError={(event) => { event.currentTarget.style.display = "none"; }}
                                                                />
                                                            ) : (
                                                                <div className="flex h-full items-center justify-center text-gray-300">
                                                                    <FiPackage size={28} />
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="px-2.5 pt-2">
                                                            <p className="line-clamp-2 min-h-8 text-xs font-bold leading-4 text-slate-800">{combo.name}</p>
                                                            <p className="truncate text-[9px] font-semibold text-primary-dark">Combo</p>
                                                        </div>
                                                    </button>
                                                    <div className="flex min-h-9 items-center justify-between gap-1 px-2.5 pb-2">
                                                        <span className="whitespace-nowrap text-[10px] font-black text-primary-dark sm:text-xs">{formatCurrency(price, { compact: false })}</span>
                                                        {quantity === 0 ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleComboClick(combo)}
                                                                aria-label={`Add combo ${combo.name}`}
                                                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary-dark"
                                                            >
                                                                <FiPlus size={15} />
                                                            </button>
                                                        ) : (
                                                            <div className="flex shrink-0 items-center gap-1 rounded-full bg-orange-50 p-0.5 text-primary-dark">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleComboQuantityChange(combo.id, -1)}
                                                                    aria-label={`Decrease ${combo.name} quantity`}
                                                                    className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-orange-100"
                                                                >
                                                                    <FiMinus size={12} />
                                                                </button>
                                                                <span className="min-w-4 text-center text-xs font-black">{quantity}</span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleComboQuantityChange(combo.id, 1)}
                                                                    aria-label={`Increase ${combo.name} quantity`}
                                                                    className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-orange-100"
                                                                >
                                                                    <FiPlus size={12} />
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <p className="rounded-xl border border-dashed border-gray-200 p-8 text-center text-sm font-medium text-gray-400">
                                        No available combos match your search.
                                    </p>
                                )}
                            </div>

                            {/* Product options popup */}
                            {selectedProductForVariant && createPortal(
                                <div
                                    className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
                                    onClick={() => setSelectedProductForVariant(null)}
                                >
                                    <div
                                        role="dialog"
                                        aria-modal="true"
                                        aria-labelledby="product-options-title"
                                        className="w-full max-w-lg space-y-6 rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200"
                                        onClick={(event) => event.stopPropagation()}
                                    >
                                        <div className="flex items-start justify-between gap-4">
                                            <div>
                                                <p className="text-[10px] font-black uppercase tracking-widest text-primary-dark">Choose product options</p>
                                                <h3 id="product-options-title" className="mt-1 text-lg font-black text-slate-800">
                                                    {selectedProductForVariant.name}
                                                </h3>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setSelectedProductForVariant(null)}
                                                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-slate-800"
                                                aria-label="Close product options"
                                            >
                                                <FiX />
                                            </button>
                                        </div>

                                        <div className="space-y-3">
                                            <p className="text-xs font-black uppercase tracking-widest text-gray-400">
                                                {getProductVariants(selectedProductForVariant).some((variant) => variant.material)
                                                    ? "Select material / finish"
                                                    : "Select color"}
                                            </p>
                                            <div className="flex flex-wrap gap-3">
                                                {getProductVariants(selectedProductForVariant).length > 0 ? getProductVariants(selectedProductForVariant).map((variant, index) => (
                                                    <button
                                                        key={index}
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedVariant(variant);
                                                            setSelectedSize(getDefaultSize(variant));
                                                        }}
                                                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${selectedVariant === variant ? "border-primary bg-orange-50 text-primary-dark" : "border-gray-200 text-slate-600 hover:border-primary"}`}
                                                        aria-pressed={selectedVariant === variant}
                                                        aria-label={`Select ${getVariantOptionLabel(variant) || `option ${index + 1}`}`}
                                                    >
                                                        <span
                                                            className="h-6 w-6 rounded-full border border-gray-200"
                                                            style={{ backgroundColor: variant.color || "#ab440d" }}
                                                        />
                                                        <span className="text-left">
                                                            <span className="block">{getVariantOptionLabel(variant) || `Option ${index + 1}`}</span>
                                                            <span className="block text-xs font-semibold opacity-75">
                                                                {formatCurrency(getProductVariantPrice(selectedProductForVariant, variant), { compact: false })}
                                                            </span>
                                                        </span>
                                                    </button>
                                                )) : (
                                                    <span className="inline-flex items-center gap-2 rounded-xl border border-primary bg-orange-50 px-3 py-2 text-sm font-bold text-primary-dark">
                                                        <span className="h-6 w-6 rounded-full border border-gray-200 bg-[#ab440d]" />
                                                        Standard
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {selectedVariant && (
                                            <div className="space-y-3">
                                                <p className="text-sm font-bold text-primary-dark">
                                                    {getVariantIdentity(selectedVariant)} · {formatCurrency(getProductVariantPrice(selectedProductForVariant, selectedVariant), { compact: false })}
                                                </p>
                                                <p className="text-xs font-black uppercase tracking-widest text-gray-400">Select Size</p>
                                                <div className="flex flex-wrap gap-2">
                                                    {Object.entries(selectedVariant.sizesStock || {}).length > 0 ? Object.entries(selectedVariant.sizesStock || {}).map(([size, stock]) => (
                                                        <button
                                                            key={size}
                                                            type="button"
                                                            disabled={parseInt(stock, 10) <= 0}
                                                            onClick={() => setSelectedSize(size)}
                                                            className={`rounded-xl border px-4 py-2 text-xs font-black transition ${selectedSize === size ? "border-primary bg-primary text-white" : "border-gray-200 bg-white text-gray-600"} ${parseInt(stock, 10) <= 0 ? "cursor-not-allowed opacity-30" : "hover:border-primary"}`}
                                                            aria-pressed={selectedSize === size}
                                                        >
                                                            {size} <span className="ml-1 opacity-70">({stock})</span>
                                                        </button>
                                                    )) : (
                                                        <span className="rounded-xl border border-primary bg-primary px-4 py-2 text-xs font-black text-white">
                                                            {selectedSize || "Free Size"}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        <button
                                            type="button"
                                            onClick={confirmAddItem}
                                            disabled={!selectedVariant || !selectedSize}
                                            className="w-full rounded-xl bg-gradient-to-r from-primary to-primary-dark py-4 text-sm font-black uppercase tracking-widest text-white shadow-md shadow-orange-200 transition-all hover:from-secondary-light hover:to-secondary-dark active:scale-95 disabled:cursor-not-allowed disabled:from-gray-300 disabled:to-gray-300 disabled:shadow-none"
                                        >
                                            Add Selection to Order
                                        </button>
                                    </div>
                                </div>,
                                document.body
                            )}

                        </div>
                    ) : (
                        /* Step 2: Customer Details */
                        <div className="create-order-customer-panel space-y-4 rounded-2xl border border-[#e0e8e2] bg-white p-4 shadow-sm sm:p-5 animate-in slide-in-from-right-4 duration-500">

                            {createdOrderId && (
                                <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                                    <span className="flex items-center gap-2 font-semibold">
                                        <FiCheckCircle className="shrink-0" />
                                        Order created successfully
                                    </span>
                                    <span className="rounded-lg bg-white px-3 py-1 font-mono font-black tracking-wide">{createdOrderId}</span>
                                </div>
                            )}

                            {/* Customer Type Selection */}
                            <div className="create-order-form-card space-y-4 rounded-2xl border border-[#eedfce] bg-gradient-to-r from-[#fff8f1] via-[#fffcf8] to-white p-4 sm:p-5">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex items-center gap-3">
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ab440d]/10 text-[#ab440d]">
                                            <FiUser size={17} />
                                        </span>
                                        <div>
                                            <h3 className="text-sm font-bold text-[#2b2118]">Customer Type</h3>
                                            <p className="text-xs text-[#7c6f63]">Choose a walk-in guest or pick a registered customer account.</p>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#e6d7c7] bg-[#f7efe6] p-1 sm:inline-flex">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsGuest(true);
                                                setFormData(prev => ({
                                                    ...prev, user_id: "", customer_name: "", customer_phone: "", customer_email: "", street_address: "", city: "", district: "", state: "", zip_code: "", country: "India"
                                                }));
                                                setUserSearchTerm("");
                                            }}
                                            className={`rounded-lg px-3.5 py-2 text-[11px] font-bold tracking-wide transition-all ${isGuest ? "bg-gradient-to-r from-[#c45318] to-[#ab440d] text-white shadow-sm shadow-orange-900/20" : "text-[#6d5c4e] hover:bg-white/70 hover:text-[#3f2a1d]"}`}
                                        >Guest Customer</button>
                                        <button
                                            type="button"
                                            onClick={() => setIsGuest(false)}
                                            className={`rounded-lg px-3.5 py-2 text-[11px] font-bold tracking-wide transition-all ${!isGuest ? "bg-gradient-to-r from-[#c45318] to-[#ab440d] text-white shadow-sm shadow-orange-900/20" : "text-[#6d5c4e] hover:bg-white/70 hover:text-[#3f2a1d]"}`}
                                        >Registered Customer</button>
                                    </div>
                                </div>

                                {!isGuest && (
                                    <div className="relative">
                                        <div className="pointer-events-none absolute inset-y-0 left-4 flex items-center">
                                            <FiSearch className="text-[#9b8c7d]" />
                                        </div>
                                        <input
                                            type="text"
                                            placeholder="Search registered users by name, email or phone..."
                                            value={userSearchTerm}
                                            onChange={(e) => setUserSearchTerm(e.target.value)}
                                            className="w-full rounded-xl border border-[#d7ded7] bg-white py-2.5 pl-11 pr-4 text-sm font-medium text-[#2b2118] shadow-sm outline-none transition placeholder:text-[#9ea7a0] focus:border-[#267568] focus:ring-4 focus:ring-teal-700/10"
                                        />
                                        {userSearchTerm && filteredUsers.length > 0 && (
                                            <div className="absolute z-20 mt-2 max-h-60 w-full overflow-y-auto rounded-2xl border border-[#e3dfd8] bg-white shadow-xl">
                                                {filteredUsers.map(user => (
                                                    <button
                                                        key={user.id}
                                                        type="button"
                                                        onClick={() => handleSelectUser(user)}
                                                        className="flex w-full flex-col border-b border-slate-100 px-5 py-3 text-left transition-colors last:border-0 hover:bg-orange-50/60"
                                                    >
                                                        <span className="text-sm font-bold text-slate-800">{user.name || user.username}</span>
                                                        <div className="mt-1 flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                                            <span>{user.phone}</span>
                                                            {user.email && <span>• {user.email}</span>}
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Contact Details */}
                            <div className="create-order-form-card space-y-4 rounded-2xl border border-[#e3e9e4] bg-[#fbfcfa] p-4 sm:p-5">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#267568]/10 text-[#267568]">
                                        <FiUser size={16} />
                                    </span>
                                    <h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#2c3f36]">Customer Details</h3>
                                </div>
                                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                                    <div className="space-y-1.5">
                                        <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#5e6e65]">
                                            <FiUser size={13} className="text-[#ab440d]" /> Customer Name <span className="text-[#ab440d]">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Full name"
                                            value={formData.customer_name}
                                            onChange={(e) => setFormData(p => ({ ...p, customer_name: e.target.value }))}
                                            className="w-full rounded-xl border border-[#d7ded7] bg-white px-3.5 py-2.5 text-sm font-medium text-[#2b2118] shadow-sm outline-none transition placeholder:text-[#9ea7a0]"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#5e6e65]">
                                            <FiPhone size={13} className="text-[#ab440d]" /> Phone Number <span className="text-[#ab440d]">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Contact number"
                                            value={formData.customer_phone}
                                            onChange={(e) => setFormData(p => ({ ...p, customer_phone: e.target.value }))}
                                            className="w-full rounded-xl border border-[#d7ded7] bg-white px-3.5 py-2.5 text-sm font-medium text-[#2b2118] shadow-sm outline-none transition placeholder:text-[#9ea7a0]"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#5e6e65]">
                                            <FiMail size={13} className="text-[#ab440d]" /> Email Address
                                        </label>
                                        <input
                                            type="email"
                                            placeholder="Optional email"
                                            value={formData.customer_email}
                                            onChange={(e) => setFormData(p => ({ ...p, customer_email: e.target.value }))}
                                            className="w-full rounded-xl border border-[#d7ded7] bg-white px-3.5 py-2.5 text-sm font-medium text-[#2b2118] shadow-sm outline-none transition placeholder:text-[#9ea7a0]"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Shipping Details */}
                            <div className="create-order-form-card space-y-4 rounded-2xl border border-[#e3e9e4] bg-[#fbfcfa] p-4 sm:p-5">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#267568]/10 text-[#267568]">
                                        <FiMapPin size={16} />
                                    </span>
                                    <h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#2c3f36]">
                                        Shipping Details <span className="text-[#ab440d]">*</span>
                                    </h3>
                                </div>

                                <div className="space-y-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-bold text-[#5e6e65]">
                                            Street Address <span className="text-[#ab440d]">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Street Address / Area / Landmark"
                                            value={formData.street_address}
                                            onChange={(e) => setFormData(p => ({ ...p, street_address: e.target.value }))}
                                            className="w-full rounded-xl border border-[#d7ded7] bg-white px-3.5 py-2.5 text-sm font-medium text-[#2b2118] shadow-sm outline-none transition placeholder:text-[#9ea7a0]"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                                        <div className="space-y-1.5">
                                            <label className="text-[11px] font-bold text-[#5e6e65]">
                                                City <span className="text-[#ab440d]">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="City"
                                                value={formData.city}
                                                onChange={(e) => setFormData(p => ({ ...p, city: e.target.value }))}
                                                className="w-full rounded-xl border border-[#d7ded7] bg-white px-3.5 py-2.5 text-sm font-medium text-[#2b2118] shadow-sm outline-none transition placeholder:text-[#9ea7a0]"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[11px] font-bold text-[#5e6e65]">District</label>
                                            <input
                                                type="text"
                                                placeholder="District"
                                                value={formData.district}
                                                onChange={(e) => setFormData(p => ({ ...p, district: e.target.value }))}
                                                className="w-full rounded-xl border border-[#d7ded7] bg-white px-3.5 py-2.5 text-sm font-medium text-[#2b2118] shadow-sm outline-none transition placeholder:text-[#9ea7a0]"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[11px] font-bold text-[#5e6e65]">
                                                State / UT <span className="text-[#ab440d]">*</span>
                                            </label>
                                            <MachDropdown
                                                value={formData.state || "Select a state or union territory"}
                                                onChange={(value) => setFormData((previous) => ({ ...previous, state: value }))}
                                                ariaLabel="State"
                                                options={INDIAN_STATE_OPTIONS}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <label className="text-[11px] font-bold text-[#5e6e65]">
                                                Zip Code <span className="text-[#ab440d]">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="Postal / PIN code"
                                                value={formData.zip_code}
                                                onChange={(e) => setFormData(p => ({ ...p, zip_code: e.target.value }))}
                                                className="w-full rounded-xl border border-[#d7ded7] bg-white px-3.5 py-2.5 text-sm font-medium text-[#2b2118] shadow-sm outline-none transition placeholder:text-[#9ea7a0]"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[11px] font-bold text-[#5e6e65]">Country</label>
                                            <input
                                                type="text"
                                                placeholder="Country"
                                                value={formData.country}
                                                onChange={(e) => setFormData(p => ({ ...p, country: e.target.value }))}
                                                className="w-full rounded-xl border border-[#d7ded7] bg-white px-3.5 py-2.5 text-sm font-medium text-[#2b2118] shadow-sm outline-none transition placeholder:text-[#9ea7a0]"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Payment & Order Type */}
                            <div className="create-order-form-card space-y-4 rounded-2xl border border-[#eedfce] bg-gradient-to-r from-[#fff8f1] via-[#fffcf8] to-white p-4 sm:p-5">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#ab440d]/10 text-[#ab440d]">
                                        <FiCreditCard size={16} />
                                    </span>
                                    <h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#2c3f36]">Payment &amp; Order Type</h3>
                                </div>
                                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-bold text-[#5e6e65]">Order Type</label>
                                        <div className="flex h-[46px] w-full items-center rounded-xl border border-[#ecc9aa] bg-[#fff4e8] px-3.5 text-sm font-bold text-[#8a3609]">
                                            {orderComposition === "Select items" ? "Select items to set type" : `${orderComposition} Order`}
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-bold text-[#5e6e65]">Payment Type</label>
                                        <MachDropdown
                                            value={formData.payment_method}
                                            onChange={(value) => setFormData(p => ({ ...p, payment_method: value }))}
                                            ariaLabel="Payment type"
                                            options={[
                                                { value: "Cash", label: "Cash" },
                                                { value: "UPI", label: "UPI" },
                                                { value: "Card", label: "Card" }
                                            ]}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-bold text-[#5e6e65]">Order Status</label>
                                        <MachDropdown
                                            value={formData.status}
                                            onChange={(value) => setFormData(p => ({ ...p, status: value }))}
                                            ariaLabel="Order status"
                                            options={[
                                                { value: "Order Placed", label: "Order Placed" },
                                                { value: "Packing", label: "Packing" },
                                                { value: "Shipping", label: "Shipping" },
                                                { value: "Out for Delivery", label: "Out for Delivery" },
                                                { value: "Delivered", label: "Delivered" },
                                                { value: "Cancelled", label: "Cancelled" }
                                            ]}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Sidebar Summary */}
                <div className="create-order-summary-column min-h-0 overflow-y-auto lg:col-start-3 lg:row-start-1 lg:overflow-y-auto">
                    <div className="create-order-summary sticky top-0 flex h-full min-h-0 flex-col overflow-hidden rounded-2xl p-5 text-white shadow-xl sm:p-5">
                        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto">
                            {/* Summary Header */}
                            <div className="create-order-summary-head flex items-center justify-between gap-3 border-b border-white/12 pb-4">
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#e8be98]">Checkout</p>
                                    <h3 className="mt-0.5 text-lg font-extrabold tracking-tight text-[#fffaf0]">Order Summary</h3>
                                </div>
                                <div className="create-order-summary-count inline-flex items-center gap-1.5 rounded-full border border-[#f0c79e]/28 bg-white/[0.08] px-3 py-1 text-[11px] font-bold text-[#ffe2c4]">
                                    <span>Items</span>
                                    <span className="rounded-full bg-[#d46922]/55 px-1.5 py-0.5 text-[10px] font-black leading-none text-white">
                                        {formData.items.length}
                                    </span>
                                </div>
                            </div>

                            {/* Items List */}
                            <div className="space-y-3">
                                {formData.items.length > 0 ? (
                                    <div className="max-h-60 space-y-2.5 overflow-y-auto pr-0.5">
                                        {formData.items.map((item, index) => (
                                            <div
                                                key={`${item.product_id}-${item.variant_color}-${item.variant_size}-${index}`}
                                                className="flex items-center gap-3 rounded-xl border border-white/[0.09] bg-white/[0.05] p-2.5"
                                            >
                                                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-white/12 bg-white/[0.08]">
                                                    {item.image ? (
                                                        <img
                                                            src={resolveImageUrl(item.image)}
                                                            alt=""
                                                            className="h-full w-full object-cover"
                                                            onError={(event) => { event.currentTarget.style.display = "none"; }}
                                                        />
                                                    ) : (
                                                        <div className="flex h-full items-center justify-center text-[#d8c4b0]">
                                                            <FiPackage size={18} />
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-[13px] font-bold text-[#fffaf0]">{item.name}</p>
                                                    <p className="mt-0.5 truncate text-[11px] text-white/60">
                                                        {item.variant_color || "Standard"}{item.variant_size ? ` · ${item.variant_size}` : ""}
                                                    </p>
                                                    <div className="mt-2 flex items-center justify-between gap-2">
                                                        <div className="flex items-center gap-1.5">
                                                            <div className="inline-flex items-center gap-1 rounded-lg border border-white/14 bg-black/20 p-0.5">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleQuantityChange(index, item.quantity - 1)}
                                                                    disabled={item.quantity <= 1}
                                                                    aria-label={`Decrease ${item.name} quantity`}
                                                                    className="flex h-6 w-6 items-center justify-center rounded-md text-white transition hover:bg-white/12 disabled:cursor-not-allowed disabled:opacity-35"
                                                                >
                                                                    <FiMinus size={11} />
                                                                </button>
                                                                <span className="min-w-[18px] text-center text-xs font-bold tabular-nums">{item.quantity}</span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleQuantityChange(index, item.quantity + 1)}
                                                                    aria-label={`Increase ${item.name} quantity`}
                                                                    className="flex h-6 w-6 items-center justify-center rounded-md text-white transition hover:bg-white/12"
                                                                >
                                                                    <FiPlus size={11} />
                                                                </button>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRemoveItem(index)}
                                                                aria-label={`Remove ${item.name} from order`}
                                                                className="rounded-md p-1.5 text-rose-200/80 transition hover:bg-rose-500/20 hover:text-rose-100"
                                                            >
                                                                <FiTrash2 size={13} />
                                                            </button>
                                                        </div>
                                                        <span className="shrink-0 text-[13px] font-extrabold tabular-nums text-[#ffe3c2]">
                                                            {formatCurrency(item.total, { compact: false })}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.03] px-4 py-6 text-center">
                                        <FiPackage size={22} className="mx-auto mb-2 text-white/35" />
                                        <p className="text-xs font-semibold text-white/55">No products added yet.</p>
                                    </div>
                                )}
                            </div>

                            {gstSettingsError ? (
                                <div className="flex items-start justify-between gap-3 rounded-xl border border-red-300/30 bg-red-500/12 p-3 text-xs text-red-100">
                                    <p role="alert">GST settings could not be loaded: {gstSettingsError}</p>
                                    <button type="button" onClick={() => {
                                        setGstSettingsError("");
                                        setGstSettingsReloadKey((key) => key + 1);
                                    }} className="shrink-0 font-bold underline">
                                        Retry
                                    </button>
                                </div>
                            ) : !gstSettings ? (
                                <p className="text-xs font-semibold text-white/60">Loading GST settings...</p>
                            ) : null}

                            {/* Pricing Breakdown Card */}
                            <div className="create-order-totals-box space-y-4 rounded-2xl border border-white/10 bg-black/22 p-4">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="font-semibold text-white/70">Subtotal</span>
                                    <span className="font-bold tabular-nums text-[#fffaf0]">
                                        {formatCurrency(orderTotals.subtotal, { compact: false })}
                                    </span>
                                </div>

                                {gstAvailable && (
                                    <fieldset className="space-y-2 border-t border-white/10 pt-3">
                                        <legend className="text-xs font-bold uppercase tracking-wider text-white/65">GST for this order</legend>
                                        <div className="grid grid-cols-2 gap-2">
                                            <label className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-bold transition ${includeGst ? "border-[#ebb482]/60 bg-[#d46922]/22 text-white" : "border-white/12 bg-white/[0.04] text-white/65"}`}>
                                                <input
                                                    type="radio"
                                                    name="order-gst-inclusion"
                                                    value="include"
                                                    checked={includeGst}
                                                    onChange={() => setOrderGstIncluded(true)}
                                                    className="accent-[#e07d34]"
                                                />
                                                Include GST
                                            </label>
                                            <label className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-bold transition ${!includeGst ? "border-[#ebb482]/60 bg-[#d46922]/22 text-white" : "border-white/12 bg-white/[0.04] text-white/65"}`}>
                                                <input
                                                    type="radio"
                                                    name="order-gst-inclusion"
                                                    value="exclude"
                                                    checked={!includeGst}
                                                    onChange={() => setOrderGstIncluded(false)}
                                                    className="accent-[#e07d34]"
                                                />
                                                Exclude GST
                                            </label>
                                        </div>
                                        {!includeGst && (
                                            <p className="text-[11px] font-medium text-white/55">GST will not be charged or counted in GST report totals.</p>
                                        )}
                                    </fieldset>
                                )}

                                {gstEnabled && (
                                    <div className="space-y-2 border-t border-white/10 pt-3">
                                        <div className="flex items-center justify-between gap-3 text-sm font-bold">
                                            <label htmlFor="order-gst-rate" className="text-white/75">GST rate</label>
                                            <div className="create-order-unit-input">
                                                <input
                                                    id="order-gst-rate"
                                                    type="number"
                                                    min="0"
                                                    max="100"
                                                    step="0.01"
                                                    value={formData.gst_rate}
                                                    onChange={(event) => updatePricing({ gst_rate: event.target.value })}
                                                    aria-label="GST rate percentage"
                                                />
                                                <span>%</span>
                                            </div>
                                        </div>
                                        <div className="flex justify-between text-xs font-medium text-white/60">
                                            <span>GST on subtotal (before discount)</span>
                                            <span className="tabular-nums">{formatCurrency(orderTotals.gst_amount, { compact: false })}</span>
                                        </div>
                                    </div>
                                )}

                                <div className="space-y-2.5 border-t border-white/10 pt-3">
                                    <div className="flex items-center justify-between gap-2 text-sm font-bold">
                                        <label htmlFor="order-discount-value" className="text-white/75">Discount</label>
                                        <div className="flex items-center gap-2">
                                            <select
                                                value={formData.discount_type}
                                                onChange={(event) => updatePricing({ discount_type: event.target.value })}
                                                className="create-order-discount-select appearance-none"
                                                aria-label="Discount type"
                                            >
                                                <option value="percentage">Percent</option>
                                                <option value="fixed">Fixed ₹</option>
                                            </select>
                                            <div className="create-order-unit-input">
                                                <input
                                                    id="order-discount-value"
                                                    type="number"
                                                    min="0"
                                                    max={formData.discount_type === "percentage" ? 100 : orderTotals.subtotal}
                                                    step="0.01"
                                                    value={formData.discount_value}
                                                    onChange={(event) => updatePricing({ discount_value: event.target.value })}
                                                    aria-label={formData.discount_type === "percentage" ? "Discount percentage" : "Discount amount"}
                                                />
                                                <span>{formData.discount_type === "percentage" ? "%" : "₹"}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex justify-between text-xs font-medium text-white/60">
                                        <span>Discount applied</span>
                                        <span className="tabular-nums text-emerald-300">-{formatCurrency(orderTotals.discount_amount, { compact: false })}</span>
                                    </div>
                                </div>

                                {pricingError && (
                                    <p role="alert" className="rounded-lg border border-amber-300/30 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200">{pricingError}</p>
                                )}

                                <div className="flex items-center justify-between gap-3 border-t border-white/14 pt-3.5">
                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ebb990]">Grand Total</p>
                                        <p className="mt-0.5 text-[11px] text-white/50">Payable amount</p>
                                    </div>
                                    <h2 className="text-2xl font-black tabular-nums tracking-tight text-[#fffaf0]">
                                        {formatCurrency(orderTotals.total_amount, { compact: false })}
                                    </h2>
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 shrink-0 space-y-2.5 border-t border-white/10 pt-4">
                            {step === 1 ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!gstSettings) return toast.error(gstSettingsError || "GST settings are still loading.");
                                        if (formData.items.length === 0) return toast.error("Please add products first");
                                        if (pricingError) return toast.error(pricingError);
                                        setStep(2);
                                    }}
                                    className="create-order-btn-primary group flex w-full items-center justify-center gap-2.5 rounded-xl py-3.5 text-sm font-extrabold text-white transition-all active:scale-[0.99]"
                                >
                                    <span>Next Details</span>
                                    <FiArrowRight className="transition-transform group-hover:translate-x-1" />
                                </button>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        onClick={handleSubmit}
                                        disabled={loading || Boolean(createdOrderId) || !gstSettings}
                                        className="create-order-btn-primary flex w-full items-center justify-center gap-2.5 rounded-xl py-3.5 text-sm font-extrabold text-white transition-all active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {loading ? <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : (
                                            <>
                                                <FiCheckCircle size={17} />
                                                <span>Create Shop Order</span>
                                            </>
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setStep(1)}
                                        className="create-order-btn-secondary flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-white/85 transition-all"
                                    >
                                        <FiArrowLeft size={14} />
                                        <span>Go Back to Edit Items</span>
                                    </button>
                                </>
                            )}
                        </div>
                    </div>


                </div>
            </div>
        </div>
    );
};

export default CreateOrder;
