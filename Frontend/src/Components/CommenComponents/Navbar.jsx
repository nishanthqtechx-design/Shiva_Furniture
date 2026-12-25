import React, { useContext, useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../../PrivateRouter/AuthContext";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import {
  Menu,
  X,
  User,
  LogOut,
  Heart,
  ShoppingCart,
  Search,
} from "lucide-react";
import PageContainer from "./PageContainer";
import api from "../../api";
import { FiHome, FiShoppingBag, FiGrid, FiFileText, FiInfo, FiShield, FiPhone, FiChevronDown, FiMoon, FiCoffee, FiMonitor, FiUser, FiLogOut, FiSun, FiSmile } from "react-icons/fi";
import { FiChevronLeft, FiChevronRight, FiTag } from "react-icons/fi";
import CartDrawer from "./CartDrawer";
import WishlistDrawer from "./WishlistDrawer";
import { resolveMediaUrl } from "../../utils/media";
import { categoryIsVisible } from "../../utils/categories";
import "./Navbar.css";

const ALL_ROOM_LINKS = [
  { name: "Living Room", slug: "living-room", icon: FiHome,    description: "Relax and unwind" },
  { name: "Bedroom",     slug: "bedroom",      icon: FiMoon,    description: "Restful essentials" },
  { name: "Dining Room", slug: "dining-room",  icon: FiCoffee,  description: "Gather around" },
  { name: "Home Office", slug: "home-office",  icon: FiMonitor, description: "Work comfortably" },
  { name: "Kids Room",   slug: "kids-room",    icon: FiSmile,   description: "Fun & functional" },
  { name: "Outdoor",     slug: "outdoor",      icon: FiSun,     description: "Open-air living" },
];

const MOBILE_PAGE_LINKS = [
  { label: "About Us", to: "/about", icon: FiInfo },
  { label: "Privacy Policy", to: "/privacy-policy", icon: FiShield },
  { label: "Contact Us", to: "/contactus", icon: FiPhone },
];

function getCategoryImage(images) {
  if (Array.isArray(images)) return resolveMediaUrl(images[0] || "");
  if (typeof images !== "string" || !images) return "";

  try {
    const parsedImages = JSON.parse(images);
    return resolveMediaUrl(Array.isArray(parsedImages) ? parsedImages[0] : "");
  } catch {
    return resolveMediaUrl(images);
  }
}

function getProductImage(product) {
  let images = product?.images;
  if (typeof images === "string") {
    try {
      images = JSON.parse(images);
    } catch {
      images = [images];
    }
  }

  const imageIndex = Number(product?.main_image_index) || 0;
  const galleryImage = Array.isArray(images) ? images[imageIndex] || images[0] : "";
  const variantImage = product?.variants?.find((item) => item.image || item.images?.length);
  const image = galleryImage || product?.image ||
    variantImage?.image || variantImage?.images?.[0];
  return resolveMediaUrl(image);
}

const Navbar = () => {

  const { user, logout, profileName } = useContext(AuthContext);
  const { cart, wishlist } = useContext(StoreContext);
  const [mobilePages, setMobilePages] = useState(false);
  const navigate = useNavigate();

  const [mobileMenu, setMobileMenu] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [logoutConfirm, setLogoutConfirm] = useState(false);
  const [roomsMenu, setRoomsMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [searchSuggestionsOpen, setSearchSuggestionsOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [roomLinks, setRoomLinks] = useState(ALL_ROOM_LINKS); // show all optimistically
  const [categoryMenu, setCategoryMenu] = useState(false);
  const [pagesMenu, setPagesMenu] = useState(false);
  const [mobileCategory, setMobileCategory] = useState(false);
  const [mobileRoom, setMobileRoom] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [orderCount, setOrderCount] = useState(0);

  const profileInitial = String(profileName || "U").trim().charAt(0).toUpperCase() || "U";
  const profileImage = user?.profile_image ? resolveMediaUrl(user.profile_image) : "";
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const activeCategory = searchParams.get("category");
  const activeRoom = searchParams.get("room");
  const isCategoryActive = location.pathname === "/shop" && Boolean(activeCategory);
  const isRoomActive = location.pathname === "/shop" && Boolean(activeRoom);
  const isProductDetailsActive = location.pathname.startsWith("/products/");
  const isPagesActive = ["/about", "/contactus", "/privacy-policy"].includes(location.pathname);

  const menuRef = useRef();
  const categoryRef = useRef();
  const roomsRef = useRef();
  const pagesRef = useRef();
  const cartTriggerRef = useRef(null);
  const wishlistTriggerRef = useRef(null);
  const searchRef = useRef(null);

  const confirmLogout = () => {
    logout();
    setLogoutConfirm(false);
    setUserMenu(false);
    navigate("/login", { replace: true });
  };

  const closeMobileMenu = () => {
    setMobileMenu(false);
    setMobileCategory(false);
    setMobileRoom(false);
    setMobilePages(false);
  };

  const openCart = (event) => {
    cartTriggerRef.current = event.currentTarget;
    setCartOpen(true);
  };

  const closeCart = () => {
    setCartOpen(false);
    if (cartTriggerRef.current?.isConnected && cartTriggerRef.current.getClientRects().length) {
      cartTriggerRef.current.focus();
    } else if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const openWishlist = (event) => {
    wishlistTriggerRef.current = event.currentTarget;
    setWishlistOpen(true);
  };

  const closeWishlist = () => {
    setWishlistOpen(false);
    if (wishlistTriggerRef.current?.isConnected && wishlistTriggerRef.current.getClientRects().length) {
      wishlistTriggerRef.current.focus();
    } else if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {

    const handler = (e) => {

      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setUserMenu(false);
      }

      if (categoryRef.current && !categoryRef.current.contains(e.target)) {
        setCategoryMenu(false);
      }

      if (roomsRef.current && !roomsRef.current.contains(e.target)) {
        setRoomsMenu(false);
      }

      if (pagesRef.current && !pagesRef.current.contains(e.target)) {
        setPagesMenu(false);
      }

      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchSuggestionsOpen(false);
      }

    };

    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);

  }, []);

  useEffect(() => {
    const query = searchQuery.trim();
    if (!query) {
      return undefined;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      try {
        const { data } = await api.get("/products", {
          params: { page: 1, limit: 8, search: query, status: "Active" },
        });
        if (!cancelled) {
          setSearchSuggestions(Array.isArray(data?.products) ? data.products : []);
          setSearchSuggestionsOpen(true);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Live product search failed:", error);
          setSearchSuggestions([]);
          setSearchSuggestionsOpen(true);
        }
      } finally {
        if (!cancelled) setSearchLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery]);

  // Fetch categories
  useEffect(() => {

    const fetchCategories = async () => {
      try {
        const res = await api.get("/categories");
        setCategories(Array.isArray(res.data) ? res.data.filter(categoryIsVisible) : []);
      } catch (error) {
        console.error(error);
      }
    };

    fetchCategories();

  }, []);

  // Fetch rooms with products only
  useEffect(() => {
    let cancelled = false;
    api.get("/products/rooms")
      .then(({ data }) => {
        if (cancelled) return;
        const withProducts = new Set(
          data.filter((r) => r.productCount > 0).map((r) => r.slug)
        );
        setRoomLinks(ALL_ROOM_LINKS.filter((r) => withProducts.has(r.slug)));
      })
      .catch(() => { /* keep all rooms on error */ });
    return () => { cancelled = true; };
  }, []);

  // Fetch user orders count
  useEffect(() => {
    const fetchOrderCount = async () => {
      if (!user) {
        setOrderCount(0);
        return;
      }
      try {
        const response = await api.get("/orders/mine");
        const orders = Array.isArray(response.data) ? response.data : [];
        setOrderCount(orders.filter((order) => order.status !== "Delivered").length);
      } catch (error) {
        console.error("Error fetching order count:", error);
      }
    };

    fetchOrderCount();
    // Refresh order count every 30 seconds
    const interval = setInterval(fetchOrderCount, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const navClass = ({ isActive }) =>
    `storefront-nav-link inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-2 text-xs font-semibold transition-colors xl:px-3 xl:text-[13px] ${
      isActive
        ? "storefront-nav-link-active"
        : ""
    }`;
  const handleSearch = (event) => {
    event.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;
    navigate(`/shop?search=${encodeURIComponent(query)}`);
    setSearchSuggestionsOpen(false);
    setSearchOpen(false);
    closeMobileMenu();
  };
  const handleSuggestionClick = (product) => {
    const identifier = String(product.url_slug || product.id || product.product_id || "");
    if (!identifier) return;
    navigate(`/products/${encodeURIComponent(identifier)}`);
    setSearchQuery("");
    setSearchSuggestionsOpen(false);
  };
  const featuredCollectionImage = categories.length > 0
    ? getCategoryImage(categories[0].images)
    : "";

  return (

    <nav className="storefront-nav sticky top-0 z-50 py-2 backdrop-blur-md">
      <PageContainer>
        <div className="storefront-nav-shell flex min-h-[68px] flex-wrap items-center justify-start gap-2 rounded-2xl px-3 sm:min-h-[76px] sm:gap-3 sm:px-4 xl:rounded-[28px] xl:px-4 xl:flex-nowrap">
          <button
            type="button"
            onClick={() => mobileMenu ? closeMobileMenu() : setMobileMenu(true)}
            aria-label={mobileMenu ? "Close menu" : "Open menu"}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary text-white transition hover:bg-primary-dark sm:h-9 sm:w-9 xl:hidden"
          >
            {mobileMenu ? <X size={18} /> : <Menu size={18} />}
          </button>

          <Link
            to="/"
            className="storefront-nav-brand flex shrink-0 items-center"
            aria-label="Shiva Furniture's home"
          >
            <span className="storefront-brand-mark" aria-hidden="true">
              <img src="/images/logo_1.webp" alt="" />
            </span>
            <span className="storefront-brand-name" aria-hidden="true">
              <span>Shiva</span>
              <small>Furniture's</small>
            </span>
          </Link>

          <span aria-hidden="true" className="hidden h-12 w-px shrink-0 bg-[#dfcbb5] xl:block" />

          <div className="storefront-nav-links hidden flex-1 items-center justify-center gap-0 xl:flex xl:gap-1">
            <NavLink to="/" end className={navClass}>Home</NavLink>
            <NavLink
              to="/shop"
              className={({ isActive }) =>
                `${navClass({ isActive: isProductDetailsActive || (isActive && !isCategoryActive && !isRoomActive) })} inline-flex items-center gap-1`
              }
            >
              Shop 
            </NavLink>

            <div className="storefront-category-menu-trigger relative" ref={categoryRef}>
              <button
                type="button"
                onClick={() => {
                  setCategoryMenu(!categoryMenu);
                  setRoomsMenu(false);
                }}
                className={navClass({ isActive: categoryMenu || isCategoryActive })}
                aria-expanded={categoryMenu}
              >
                Collections
                <FiChevronDown className={`transition-transform ${categoryMenu ? "rotate-180" : ""}`} />
              </button>
              {categoryMenu && (
                <div className="storefront-mega-menu absolute left-1/2 top-full z-[70] mt-3 w-[min(90vw,1460px)] overflow-hidden rounded-[26px] border border-[#ead6c0] bg-white">
                  <div className="storefront-mega-layout">
                    <Link
                      to="/shop"
                      onClick={() => setCategoryMenu(false)}
                      className="storefront-mega-feature"
                    >
                      {featuredCollectionImage && (
                        <img src={featuredCollectionImage} alt="" loading="lazy" />
                      )}
                      <span className="storefront-mega-feature-shade" />
                      <span className="storefront-mega-feature-content">
                        <span className="storefront-mega-eyebrow">MADE FOR YOUR HOME</span>
                        <span className="storefront-mega-feature-title">Explore Our Furniture Collections</span>
                        <span className="storefront-mega-feature-rule" />
                        <span className="storefront-mega-feature-cta">Shop Collections <FiChevronRight size={18} /></span>
                      </span>
                    </Link>

                    <div className="storefront-mega-content">
                      <div className="storefront-mega-heading">
                        <div>
                          <p className="storefront-mega-eyebrow">FIND YOUR STYLE</p>
                          <h3>Shop furniture by collection</h3>
                        </div>
                        <span>{categories.length} collections</span>
                      </div>

                      {categories.length > 0 ? (
                        <div className="storefront-mega-categories">
                          {categories.slice(0, 5).map((cat) => {
                            const image = getCategoryImage(cat.images);
                            const isActive = isCategoryActive && activeCategory === cat.name;
                            return (
                              <Link
                                key={cat.catId || cat.id || cat.name}
                                to={`/shop?category=${encodeURIComponent(cat.name)}`}
                                onClick={() => {
                                  setCategoryMenu(false);
                                  window.scrollTo({ top: 0, behavior: "instant" });
                                }}
                                className={`storefront-mega-category${isActive ? " is-active" : ""}`}
                              >
                                <span className="storefront-mega-category-image">
                                  {image ? (
                                    <img src={image} alt="" loading="lazy" />
                                  ) : (
                                    <FiTag size={28} />
                                  )}
                                </span>
                                <span className="storefront-mega-category-name">{cat.name}</span>
                              </Link>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="storefront-mega-empty">
                          Explore furniture made for every room in your home.
                        </div>
                      )}

                      <div className="storefront-mega-quicklinks">
                        <Link to="/shop?sort=featured" onClick={() => setCategoryMenu(false)}>
                          <FiGrid size={21} />
                          <span>Featured Picks</span>
                        </Link>
                        <Link to="/shop?onSale=true" onClick={() => setCategoryMenu(false)}>
                          <FiTag size={21} />
                          <span>Offer Zone</span>
                        </Link>
                        <Link to="/combo" onClick={() => setCategoryMenu(false)}>
                          <FiShoppingBag size={21} />
                          <span>Combo Deals</span>
                        </Link>
                        <Link to="/shop" onClick={() => setCategoryMenu(false)} className="storefront-mega-view-all">
                          View All Collections <FiChevronRight size={18} />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="relative" ref={roomsRef}>
              <button
                type="button"
                onClick={() => {
                  setRoomsMenu(!roomsMenu);
                  setCategoryMenu(false);
                }}
                className={navClass({ isActive: roomsMenu || isRoomActive })}
                aria-expanded={roomsMenu}
              >
                Shop by room
                <FiChevronDown className={`transition-transform ${roomsMenu ? "rotate-180" : ""}`} />
              </button>
              {roomsMenu && (
                <div className="absolute left-1/2 top-full z-[70] mt-3 w-[min(90vw,540px)] -translate-x-1/2 overflow-hidden rounded-2xl border border-[#f1dfca] bg-white">
                  {/* Header — same as Collections */}
                  <div className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#fff5e9] to-white px-4 py-3.5">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#ab440d]">Explore</p>
                      <h3 className="mt-0.5 text-sm font-bold text-[#351d0e]">Shop by room</h3>
                    </div>
                    <Link
                      to="/shop"
                      onClick={() => setRoomsMenu(false)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold text-[#ab440d] transition hover:bg-orange-50"
                    >
                      View all <FiChevronRight size={15} />
                    </Link>
                  </div>

                  {/* Room list — same layout as Collections */}
                  <div className="grid max-h-[60vh] grid-cols-1 gap-1 overflow-y-auto p-2 sm:grid-cols-2">
                    {roomLinks.map(({ name, slug, icon: RoomIcon, description, image }) => (
                      <Link
                        key={slug}
                        to={`/shop?room=${encodeURIComponent(slug)}`}
                        onClick={() => setRoomsMenu(false)}
                        className={`group flex min-w-0 items-center gap-3 rounded-xl border border-transparent px-2.5 py-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ab440d] ${
                          isRoomActive && activeRoom === slug
                            ? "bg-orange-50 text-[#ab440d]"
                            : "text-[#351d0e] hover:border-orange-100 hover:bg-[#fffaf5]"
                        }`}
                      >
                        {/* Thumbnail — icon inside coloured square, same as category image box */}
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#f7eee3] text-[#ab440d] ring-1 ring-[#ead9c5] transition group-hover:bg-orange-100">
                          <RoomIcon size={20} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{name}</span>
                          <span className="block text-[10px] leading-4 text-[#8b735e]">{description}</span>
                        </span>
                        <FiChevronRight size={15} className="shrink-0 text-[#b49a80] transition-transform group-hover:translate-x-0.5 group-hover:text-[#ab440d]" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <NavLink
              to="/combo"
              className={({ isActive }) =>
                `relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-xs font-bold transition xl:text-[13px] ${
                  isActive
                    ? "bg-primary text-white shadow-sm"
                    : "text-[#351d0e] hover:bg-[#fff0df] hover:text-[#ab440d]"
                }`
              }
            >
              <FiTag size={15} />
              Combos
              <span className="absolute -right-1.5 -top-1 rounded-full bg-[#351d0e] px-1.5 py-0.5 text-[8px] font-extrabold uppercase leading-none text-white">
                Hot
              </span>
            </NavLink>
            <div className="relative" ref={pagesRef}>
              <button
                type="button"
                onClick={() => setPagesMenu((current) => !current)}
                className={navClass({ isActive: pagesMenu || isPagesActive })}
                aria-expanded={pagesMenu}
              >
                Pages
                <FiChevronDown className={`transition-transform ${pagesMenu ? "rotate-180" : ""}`} />
              </button>
              {pagesMenu && (
                <div className="absolute left-1/2 top-full z-[70] mt-3 w-56 -translate-x-1/2 overflow-hidden rounded-2xl border border-[#f1dfca] bg-white py-2 shadow-[0_16px_35px_rgba(74,42,19,0.16)]">
                  {[
                    { label: "About Us", to: "/about", icon: FiFileText },
                    { label: "Contact Us", to: "/contactus", icon: FiPhone },
                    { label: "Privacy Policy", to: "/privacy-policy", icon: FiFileText },
                  ].map(({ label, to, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      onClick={() => setPagesMenu(false)}
                      className={({ isActive }) =>
                        `mx-2 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                          isActive ? "bg-primary text-white" : "text-[#351d0e] hover:bg-orange-50 hover:text-[#ab440d]"
                        }`
                      }
                    >
                      <Icon size={16} />
                      {label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          </div>

          <form
            ref={searchRef}
            onSubmit={handleSearch}
            onKeyDown={(event) => {
              if (event.key === "Escape") setSearchSuggestionsOpen(false);
            }}
            className="storefront-nav-search hidden xl:flex"
          >
            <Search size={20} aria-hidden="true" />
            <label htmlFor="desktop-furniture-search" className="sr-only">Search furniture</label>
            <input
              id="desktop-furniture-search"
              type="search"
              value={searchQuery}
              onChange={(event) => {
                const value = event.target.value;
                setSearchQuery(value);
                if (value.trim()) {
                  setSearchSuggestionsOpen(true);
                } else {
                  setSearchSuggestions([]);
                  setSearchSuggestionsOpen(false);
                  setSearchLoading(false);
                }
              }}
              onFocus={() => {
                if (searchQuery.trim()) setSearchSuggestionsOpen(true);
              }}
              placeholder="Search furniture..."
            />
            <button type="submit" aria-label="Submit furniture search">
              <Search size={18} />
            </button>
            {searchSuggestionsOpen && searchQuery.trim() && (
              <div className="storefront-nav-search-results" role="listbox" aria-label="Product suggestions">
                {searchLoading ? (
                  <p className="storefront-nav-search-message">Searching products...</p>
                ) : searchSuggestions.length > 0 ? (
                  searchSuggestions.map((product) => (
                    <button
                      key={product.id || product.product_id || product.url_slug}
                      type="button"
                      role="option"
                      onClick={() => handleSuggestionClick(product)}
                      className="storefront-nav-search-result"
                    >
                      {getProductImage(product) && (
                        <img src={getProductImage(product)} alt={product.name || "Product"} />
                      )}
                      <span>
                        <strong>{product.name}</strong>
                        {product.category && <small>{product.category}</small>}
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="storefront-nav-search-message">No matching products found.</p>
                )}
              </div>
            )}
          </form>

          <div className="storefront-nav-actions ml-auto flex shrink-0 items-center gap-0.5 text-[#351d0e] sm:gap-2 xl:gap-3 xl:border-l xl:border-[#dfcbb5] xl:pl-3">
            <div className="relative hidden sm:block xl:hidden">
              <button
                type="button"
                onClick={() => setSearchOpen(!searchOpen)}
                aria-label="Search furniture"
                aria-expanded={searchOpen}
                className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-[#fff0df] hover:text-[#ab440d] lg:rounded-xl lg:border lg:border-[#ab440d]/45 lg:bg-white"
              >
                <Search size={21} />
              </button>
              {searchOpen && (
                <form onSubmit={handleSearch} className="absolute right-0 top-full z-50 mt-3 flex w-[min(85vw,320px)] gap-2 rounded-xl border border-orange-100 bg-white p-3 shadow-xl">
                  <input
                    autoFocus
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search furniture"
                    aria-label="Search furniture"
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-orange-400"
                  />
                  <button type="submit" className="rounded-lg bg-orange-600 px-3 py-2 text-sm font-semibold text-white hover:bg-orange-700">
                    Search
                  </button>
                </form>
              )}
            </div>

            <button
              type="button"
              onClick={openWishlist}
              aria-label="Open wishlist"
              className="relative flex h-8 w-8 items-center justify-center rounded-xl transition hover:bg-[#fff0df] hover:text-[#ab440d] sm:h-10 sm:w-10 sm:rounded-full lg:rounded-xl lg:border lg:border-[#ab440d]/45 lg:bg-white"
            >
              <Heart size={21} className="max-sm:size-4" />
              {wishlist.length > 0 && (
                <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-600 px-1 text-[9px] font-bold text-white">
                  {wishlist.length > 9 ? "9+" : wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={openCart}
              aria-label="Open cart"
              className="relative flex h-8 w-8 items-center justify-center rounded-xl transition hover:bg-[#fff0df] hover:text-[#ab440d] sm:h-10 sm:w-10 sm:rounded-full lg:rounded-xl lg:border lg:border-[#ab440d]/45 lg:bg-white"
            >
              <ShoppingCart size={21} className="max-sm:size-4" />
              {cart.length > 0 && (
                <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-600 px-1 text-[9px] font-bold text-white">
                  {cart.length > 9 ? "9+" : cart.length}
                </span>
              )}
            </button>

            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenu(!userMenu)}
                  aria-label={`Open account menu for ${profileName}`}
                  aria-expanded={userMenu}
                  aria-haspopup="menu"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f7e4ca] text-xs font-bold text-[#351d0e] transition hover:bg-[#f1d3ac] sm:h-10 sm:w-10 sm:rounded-xl sm:border sm:border-[#ab440d]/45 sm:bg-white sm:text-sm lg:rounded-xl lg:border lg:border-[#ab440d]/45 lg:bg-white"
                >
                  {profileInitial}
                </button>
                {userMenu && (
                  <div className="absolute right-0 top-full z-[70] mt-3 w-[min(88vw,330px)] overflow-hidden rounded-3xl border border-[#f1dfca] bg-white">
                    <div className="bg-gradient-to-br from-[#fff0df] via-[#fff8ef] to-white p-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#ab440d] to-[#ab440d] text-lg font-bold text-white ring-4 ring-white">
                          {profileImage ? (
                            <img src={profileImage} alt="" className="h-full w-full object-cover" />
                          ) : (
                            profileInitial
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#ab440d]">Welcome back</p>
                          <p className="mt-1 truncate text-base font-bold text-[#351d0e]">{profileName}</p>
                          <p className="truncate text-xs text-[#8b735e]">{user.email || "Your Shiva Furniture's account"}</p>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1 p-2.5">
                      <Link
                        to="/account"
                        onClick={() => setUserMenu(false)}
                        className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-orange-50"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-[#ab440d] group-hover:bg-white">
                          <FiUser size={17} />
                        </span>
                        <span>
                          <span className="block text-sm font-semibold text-[#351d0e]">My Account</span>
                          <span className="block text-[11px] text-[#8b735e]">Profile and saved addresses</span>
                        </span>
                      </Link>
                      <Link
                        to="/account?tab=orders"
                        onClick={() => setUserMenu(false)}
                        className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-orange-50"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-[#ab440d] group-hover:bg-white">
                          <FiShoppingBag size={17} />
                        </span>
                        <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
                          <span>
                            <span className="block text-sm font-semibold text-[#351d0e]">My Orders</span>
                            <span className="block text-[11px] text-[#8b735e]">Track your purchases</span>
                          </span>
                          {orderCount > 0 && (
                            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#ab440d] px-2 text-xs font-bold text-white">
                              {orderCount}
                            </span>
                          )}
                        </span>
                      </Link>
                    {user.role === "admin" && (
                      <Link
                        to="/admin"
                        onClick={() => setUserMenu(false)}
                        className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-orange-50"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-[#ab440d] group-hover:bg-white">
                          <FiGrid size={17} />
                        </span>
                        <span>
                          <span className="block text-sm font-semibold text-[#351d0e]">Admin Panel</span>
                          <span className="block text-[11px] text-[#8b735e]">Manage your store</span>
                        </span>
                      </Link>
                    )}
                    </div>
                    <div className="border-t border-[#f3e7d9] p-2.5">
                    <button
                      type="button"
                      onClick={() => setLogoutConfirm(true)}
                      className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-orange-50"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-[#ab440d]">
                        <FiLogOut size={17} />
                      </span>
                      <span className="text-sm font-semibold text-[#ab440d]">Log out</span>
                    </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" aria-label="Sign in" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f7e4ca] transition hover:bg-[#f1d3ac] hover:text-[#ab440d] sm:h-10 sm:w-10 lg:rounded-xl lg:border lg:border-[#ab440d]/45 lg:bg-white">
                <User size={21} className="max-sm:size-[18px]" />
              </Link>
            )}
          </div>
        </div>
      </PageContainer>

      {logoutConfirm && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#261208]/55 px-4 py-6 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-dialog-title"
            className="w-full max-w-sm overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-2xl shadow-[#351d0e]/30"
          >
            <div className="h-2 bg-gradient-to-r from-[#ab440d] via-[#ab440d] to-[#ab440d]" />
            <div className="px-7 pb-7 pt-8 text-center sm:px-9">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-100 text-[#ab440d] ring-8 ring-orange-50">
                <LogOut size={27} strokeWidth={2.2} />
              </div>
              <h2 id="logout-dialog-title" className="text-xl font-bold tracking-tight text-[#351d0e]">
                Confirm logout
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#8b735e]">
                Are you sure you want to log out of your account?
              </p>
              <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() => setLogoutConfirm(false)}
                  className="rounded-xl border border-orange-200 bg-orange-50 px-5 py-3 text-sm font-semibold text-[#ab440d] transition hover:border-orange-300 hover:bg-orange-100 focus:outline-none focus:ring-2 focus:ring-orange-300 focus:ring-offset-2"
                >
                  Stay signed in
                </button>
                <button
                  type="button"
                  onClick={confirmLogout}
                  className="rounded-xl bg-gradient-to-r from-[#ab440d] to-[#ab440d] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:-translate-y-0.5 hover:from-[#ab440d] hover:to-[#ab440d] focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-2"
                >
                  Log out
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
      {mobileMenu && createPortal(
        <div className="fixed inset-0 z-[60] xl:hidden">

          {/* Overlay */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={closeMobileMenu}
          />

          {/* Drawer */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="absolute inset-0 flex h-full w-full flex-col bg-[#fffaf5]"
          >
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-4">
              <div className="sticky top-0 z-10 -mx-3 mb-3 flex min-h-[76px] shrink-0 items-center justify-between gap-2 border-b border-[#f0dfce] bg-[#fffaf5] px-4 py-3">
                <button
                  type="button"
                  onClick={closeMobileMenu}
                  aria-label="Close menu"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white transition hover:bg-primary-dark"
                >
                  <X size={18} />
                </button>
                <Link
                  to="/"
                  onClick={closeMobileMenu}
                  aria-label="Shiva Furniture's home"
                  className="flex min-w-0 flex-1 items-center justify-center gap-2"
                >
                  <span className="storefront-brand-mark storefront-brand-mark-mobile" aria-hidden="true">
                    <img src="/images/logo_1.webp" alt="" />
                  </span>
                  <span className="storefront-brand-name storefront-brand-name-mobile" aria-hidden="true">
                    <span>Shiva</span>
                    <small>Furniture's</small>
                  </span>
                </Link>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={(event) => {
                      closeMobileMenu();
                      openWishlist(event);
                    }}
                    aria-label="Open wishlist"
                    className="relative flex h-9 w-9 items-center justify-center rounded-xl text-[#351d0e] transition hover:bg-[#fff0df] hover:text-primary"
                  >
                    <Heart size={19} />
                    {wishlist.length > 0 && (
                      <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-600 px-1 text-[9px] font-bold text-white">
                        {wishlist.length > 9 ? "9+" : wishlist.length}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      closeMobileMenu();
                      openCart(event);
                    }}
                    aria-label="Open cart"
                    className="relative flex h-9 w-9 items-center justify-center rounded-xl text-[#351d0e] transition hover:bg-[#fff0df] hover:text-primary"
                  >
                    <ShoppingCart size={19} />
                    {cart.length > 0 && (
                      <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-600 px-1 text-[9px] font-bold text-white">
                        {cart.length > 9 ? "9+" : cart.length}
                      </span>
                    )}
                  </button>
                  <Link
                    to={user ? "/account" : "/login"}
                    onClick={closeMobileMenu}
                    aria-label={user ? "Open account" : "Sign in"}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f7e4ca] text-xs font-bold text-[#351d0e] transition hover:bg-[#f1d3ac]"
                  >
                    {user ? profileInitial : <User size={18} />}
                  </Link>
                </div>
              </div>
              <div className="px-3">

            {/* MENU SCREEN */}
            {!mobileCategory && !mobileRoom && !mobilePages && (
              <>
                <div className="flex flex-col gap-2.5">
                  <form onSubmit={handleSearch} className="relative mb-1">
                    <label htmlFor="mobile-furniture-search" className="sr-only">Search furniture</label>
                    <input
                      id="mobile-furniture-search"
                      type="search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Search furniture"
                      className="h-14 w-full rounded-2xl border border-[#f0e5da] bg-white pl-12 pr-4 text-sm font-medium text-[#351d0e] outline-none transition placeholder:text-[#8b735e] focus:border-primary"
                    />
                    <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-primary" />
                  </form>

                  <NavLink
                    to="/"
                    onClick={closeMobileMenu}
                    className={({ isActive }) =>
                      `flex min-h-[60px] items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                        isActive ? "border-primary/20 bg-[#fff0df] text-[#ab440d]" : "border-[#f0e5da] bg-white text-[#351d0e] hover:border-primary/40"
                      }`
                    }
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fff0df] text-primary"><FiHome size={16} /></span>
                    Home
                  </NavLink>

                  <NavLink
                    to="/shop"
                    onClick={closeMobileMenu}
                    className={({ isActive }) =>
                      `flex min-h-[60px] items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                        isProductDetailsActive || (isActive && !isCategoryActive && !isRoomActive)
                          ? "border-primary/20 bg-[#fff0df] text-[#ab440d]"
                          : "border-[#f0e5da] bg-white text-[#351d0e] hover:border-primary/40"
                      }`
                    }
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fff0df] text-primary"><FiShoppingBag size={16} /></span>
                    Shop
                  </NavLink>

                  <button
                    onClick={() => setMobileCategory(true)}
                    className={`flex min-h-[60px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                      isCategoryActive
                        ? "border-primary/20 bg-[#fff0df] text-[#ab440d]"
                        : "border-[#f0e5da] bg-white text-[#351d0e] hover:border-primary/40"
                    }`}
                  >
                    <span className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fff0df] text-primary"><FiGrid size={16} /></span>Categories</span>
                    <FiChevronRight size={15} className="text-primary" />
                  </button>

                  <button
                    onClick={() => setMobileRoom(true)}
                    className={`flex min-h-[60px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                      isRoomActive
                        ? "border-primary/20 bg-[#fff0df] text-[#ab440d]"
                        : "border-[#f0e5da] bg-white text-[#351d0e] hover:border-primary/40"
                    }`}
                  >
                    <span className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fff0df] text-primary"><FiHome size={16} /></span>Shop by room</span>
                    <FiChevronRight size={15} className="text-primary" />
                  </button>

                  <NavLink
                    to="/combo"
                    onClick={closeMobileMenu}
                    className={({ isActive }) =>
                      `flex min-h-[60px] items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                        isActive ? "border-primary/20 bg-[#fff0df] text-[#ab440d]" : "border-[#f0e5da] bg-white text-[#351d0e] hover:border-primary/40"
                      }`
                    }
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fff0df] text-primary"><FiTag size={16} /></span>
                    Combo Offers
                  </NavLink>

                  <button
                    onClick={() => setMobilePages(true)}
                    className={`flex min-h-[60px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                      isPagesActive
                        ? "border-primary/20 bg-[#fff0df] text-[#ab440d]"
                        : "border-[#f0e5da] bg-white text-[#351d0e] hover:border-primary/40"
                    }`}
                  >
                    <span className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fff0df] text-primary"><FiFileText size={16} /></span>Pages</span>
                    <FiChevronRight size={15} className="text-primary" />
                  </button>

                </div>
              </>
            )}

            {/* CATEGORY SCREEN */}
            {mobileCategory && (
              <>
                <div className="mb-5 flex items-center gap-3 border-b border-[#f0dfce] pb-4 pt-2">
                  <button
                    type="button"
                    onClick={() => setMobileCategory(false)}
                    aria-label="Back to mobile menu"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#f0dfce] bg-white text-[#ab440d] transition hover:bg-[#fff0df]"
                  >
                    <FiChevronLeft size={20} />
                  </button>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#ab440d]">Explore</p>
                    <h2 className="mt-0.5 text-lg font-bold text-[#351d0e]">Collections</h2>
                  </div>
                </div>

                <div className="flex flex-col space-y-3 pb-5">

                  {categories.map((cat) => {
                    const image = getCategoryImage(cat.images);
                    return (
                      <NavLink
                        key={cat.catId || cat.id || cat.name}
                        to={`/shop?category=${encodeURIComponent(cat.name)}`}
                        onClick={() => {
                          closeMobileMenu();
                          window.scrollTo({ top: 0, behavior: "instant" });
                        }}
                        className={
                          `group flex items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 text-sm font-semibold transition ${
                            isCategoryActive && activeCategory === cat.name
                              ? "border-[#ab440d] bg-[#ab440d] text-white shadow-sm"
                              : "border-orange-100 bg-white text-[#351d0e] hover:border-orange-200 hover:bg-orange-50"
                          }`
                        }
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f7eee3] text-[#a38365]">
                            {image ? (
                              <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />
                            ) : (
                              <FiTag size={16} />
                            )}
                          </span>
                          <span className="truncate">{cat.name}</span>
                        </div>
                        <FiChevronRight size={14} className="shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5" />
                      </NavLink>
                    );
                  })}

                </div>
              </>
            )}

            {/* SHOP BY ROOM SCREEN */}
            {mobileRoom && (
              <>
                <div className="mb-5 flex items-center gap-3 border-b border-[#f0dfce] pb-4 pt-2">
                  <button
                    type="button"
                    onClick={() => setMobileRoom(false)}
                    aria-label="Back to mobile menu"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#f0dfce] bg-white text-[#ab440d] transition hover:bg-[#fff0df]"
                  >
                    <FiChevronLeft size={20} />
                  </button>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#ab440d]">Explore</p>
                    <h2 className="mt-0.5 text-lg font-bold text-[#351d0e]">Shop by room</h2>
                  </div>
                </div>

                <div className="flex flex-col space-y-3 pb-5">
                  {roomLinks.map(({ name, slug, icon: RoomIcon, description }) => (
                    <NavLink
                      key={slug}
                      to={`/shop?room=${encodeURIComponent(slug)}`}
                      onClick={() => {
                        closeMobileMenu();
                        window.scrollTo({ top: 0, behavior: "instant" });
                      }}
                      className={
                        `group flex items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 text-sm font-semibold transition ${
                          isRoomActive && activeRoom === slug
                            ? "border-[#ab440d] bg-[#ab440d] text-white shadow-sm"
                            : "border-orange-100 bg-white text-[#351d0e] hover:border-orange-200 hover:bg-orange-50"
                        }`
                      }
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                          isRoomActive && activeRoom === slug ? "bg-white/15 text-white" : "bg-[#f7eee3] text-[#ab440d]"
                        }`}>
                          <RoomIcon size={20} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate">{name}</span>
                          <span className={`block text-[11px] font-normal ${
                            isRoomActive && activeRoom === slug ? "text-white/75" : "text-[#8b735e]"
                          }`}>
                            {description}
                          </span>
                        </span>
                      </div>
                      <FiChevronRight size={14} className="shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5" />
                    </NavLink>
                  ))}
                </div>
              </>
            )}

            {/* PAGES SCREEN */}
            {mobilePages && (
              <>
                <div className="mb-5 flex items-center gap-3 border-b border-[#f0dfce] pb-4 pt-2">
                  <button
                    type="button"
                    onClick={() => setMobilePages(false)}
                    aria-label="Back to mobile menu"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#f0dfce] bg-white text-[#ab440d] transition hover:bg-[#fff0df]"
                  >
                    <FiChevronLeft size={20} />
                  </button>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#ab440d]">Explore</p>
                    <h2 className="mt-0.5 text-lg font-bold text-[#351d0e]">Pages</h2>
                  </div>
                </div>

                <div className="flex flex-col space-y-3 pb-5">
                  {MOBILE_PAGE_LINKS.map(({ label, to, icon: PageIcon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      onClick={closeMobileMenu}
                      className={({ isActive }) =>
                        `group flex min-h-[68px] items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 text-sm font-semibold transition ${
                          isActive
                            ? "border-[#ab440d] bg-orange-50 text-[#ab440d]"
                            : "border-orange-100 bg-white text-[#351d0e] hover:border-orange-200 hover:bg-orange-50"
                        }`
                      }
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f7eee3] text-[#ab440d]">
                          <PageIcon size={19} />
                        </span>
                        <span className="truncate">{label}</span>
                      </span>
                      <FiChevronRight size={14} className="shrink-0 text-[#9b8876] transition-transform group-hover:translate-x-0.5" />
                    </NavLink>
                  ))}
                </div>
              </>
            )}
              </div>
            </div>
          </div>
        </div>
      , document.body
      )}
      <CartDrawer isOpen={cartOpen} onClose={closeCart} />
      <WishlistDrawer isOpen={wishlistOpen} onClose={closeWishlist} />
    </nav>

  );
};

export default Navbar;