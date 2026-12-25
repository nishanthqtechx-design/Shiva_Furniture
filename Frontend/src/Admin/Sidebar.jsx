import { useState, useEffect, useRef, useCallback } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  ClipboardList,
  PackageCheck,
  PackageSearch,
  PackagePlus,
  Boxes,
  Warehouse,
  ArrowLeftRight,
  ReceiptText,
  UsersRound,
  ContactRound,
  FilePlus2,
  Megaphone,
  Tags,
  TicketPercent,
  Clapperboard,
  MessageSquareText,
  X,
  ChevronDown,
  ChevronLeft,
  Home,
  Layers,
  Truck,
  XCircle,
  Handshake,
  Image,
  BarChart3,
  Settings,
  ArrowUpRight,
} from "lucide-react";

import { useAuth } from "../PrivateRouter/AuthContext";
import { resolveMediaUrl } from "../utils/media";
import api from "../api";
import "./Sidebar.css";

/* ================= NAV GROUPS ================= */
const navGroups = [
  {
    section: "Overview",
    items: [
      { path: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
    ],
  },
  {
    section: "Operations",
    items: [
      {
        label: "Orders",
        icon: ShoppingCart,
        children: [
          { path: "/admin/orders/new", label: "New Orders", icon: ClipboardList, countKey: "new" },
          { path: "/admin/orders/all", label: "All Orders", icon: PackageCheck, countKey: "all" },
          { path: "/admin/orders/delivery", label: "Delivery Orders", icon: Truck, countKey: "delivery" },
          { path: "/admin/orders/cancelled", label: "Cancelled Orders", icon: XCircle, countKey: "cancelled" },
        ],
      },
      {
        label: "Inventory",
        icon: Package,
        children: [
          { path: "/admin/products/all", label: "All Products", icon: PackageSearch },
          { path: "/admin/products/add", label: "Add Product", icon: PackagePlus },
          { path: "/admin/combos", label: "Combos", icon: Boxes },
          { path: "/admin/products/category", label: "Categories", icon: Layers },
          { path: "/admin/products/stock", label: "Stock Details", icon: Warehouse, exact: true },
          { path: "/admin/products/stock/movements", label: "Stock Movements", icon: ArrowLeftRight },
        ],
      },
      { path: "/admin/orders/billing", label: "Billing", icon: ReceiptText },
      { path: "/admin/users/all", label: "Customers", icon: UsersRound },
      { path: "/admin/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    section: "Growth & Partners",
    items: [
      // {
      //   label: "Dealers",
      //   icon: Handshake,
      //   children: [
      //     { path: "/admin/dealers", label: "Dealers List", icon: ContactRound },
      //     { path: "/admin/invoices/add", label: "New Invoice", icon: FilePlus2 },
      //   ],
      // },
      {
        label: "Marketing",
        icon: Megaphone,
        children: [
          { path: "/admin/offers", label: "Top Header Offers Tags", icon: Tags },
          { path: "/admin/coupons", label: "Coupons", icon: TicketPercent },
          { path: "/admin/banners", label: "Promotion Banners", icon: Image },
          { path: "/admin/videos", label: "Showcase Videos", icon: Clapperboard },
          { path: "/admin/reviews", label: "Reviews", icon: MessageSquareText },
        ],
      },
    ],
  },
];

const allNavItems = navGroups.flatMap((group) => group.items);

const matchesRoute = (pathname, item) => {
  if (item.path === "/" || item.path === "/admin" || item.exact) {
    return pathname === item.path;
  }

  if (item.children) {
    return item.children.some((child) => matchesRoute(pathname, child));
  }

  if (item.path) {
    return pathname === item.path || pathname.startsWith(`${item.path}/`);
  }

  return false;
};

const getSubBadgeClasses = (countKey, isActive) => {
  if (countKey === "new") {
    return "bg-gradient-to-r from-[#d46922] to-[#ab440d] text-[#fffaf0] shadow-[0_2px_8px_rgba(171,68,13,0.4)]";
  }
  if (countKey === "cancelled") {
    return "bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/30";
  }
  if (isActive) {
    return "bg-[#fffaf0]/15 text-[#ffe3c2] ring-1 ring-[#f3c69f]/30";
  }
  return "bg-white/[0.08] text-[#d5ddd9] ring-1 ring-white/[0.08]";
};

/* ================= SIDEBAR ================= */
const Sidebar = ({ isOpen, onClose, collapsed, onToggleCollapse }) => {
  const { user, profileName, role } = useAuth();
  const location = useLocation();
  const [orderCounts, setOrderCounts] = useState({
    all: 0,
    new: 0,
    delivery: 0,
    cancelled: 0,
  });

  const activeParentLabel =
    allNavItems.find((item) => item.children && matchesRoute(location.pathname, item))?.label ?? null;

  const [menuState, setMenuState] = useState(() => ({
    pathname: location.pathname,
    label: activeParentLabel,
  }));
  const openMenu = menuState.pathname === location.pathname ? menuState.label : activeParentLabel;

  const [flyoutState, setFlyoutState] = useState(null);
  const [tooltipState, setTooltipState] = useState(null);
  const flyoutMenu = collapsed && flyoutState?.pathname === location.pathname ? flyoutState : null;
  const tooltip = collapsed && tooltipState?.pathname === location.pathname ? tooltipState : null;
  const flyoutRef = useRef(null);
  const sidebarRef = useRef(null);

  const userName = profileName || "Admin";
  const rawRole = role ? role.charAt(0).toUpperCase() + role.slice(1) : "Administrator";
  const userRole = rawRole.toLowerCase() === userName.toLowerCase() ? "Administrator" : rawRole;
  const userAvatar = user?.profile_image ? resolveMediaUrl(user.profile_image) : "";

  /* ================= FETCH ORDER COUNTS ================= */
  useEffect(() => {
    let isMounted = true;

    const fetchOrderCounts = async () => {
      try {
        const response = await api.get("/orders");
        const payload = response?.data;
        const orders = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.data)
            ? payload.data
            : [];

        const counts = {
          all: orders.length,
          new: orders.filter((o) => {
            const status = String(o.status || "").trim();
            return status === "New Order" || status === "Order Placed";
          }).length,
          delivery: orders.filter((o) => {
            const status = String(o.status || "").trim();
            return status === "Delivery" || status === "Shipped";
          }).length,
          cancelled: orders.filter((o) => String(o.status || "").trim() === "Cancelled").length,
        };

        if (isMounted) setOrderCounts(counts);
      } catch (error) {
        console.error("Error fetching order counts:", error);
      }
    };

    fetchOrderCounts();
    const interval = setInterval(fetchOrderCounts, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const showTooltip = (label, event) => {
    if (!collapsed) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setTooltipState({
      pathname: location.pathname,
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 12,
    });
  };

  const hideTooltip = () => setTooltipState(null);

  const handleToggleCollapse = () => {
    setFlyoutState(null);
    setTooltipState(null);
    onToggleCollapse?.();
  };

  const closeMenuState = () => {
    setMenuState({ pathname: location.pathname, label: null });
    setFlyoutState(null);
    setTooltipState(null);
  };

  /* Close collapsed flyout on outside click / Escape / scroll */
  useEffect(() => {
    if (!flyoutMenu) return undefined;

    const handlePointerDown = (event) => {
      if (
        flyoutRef.current?.contains(event.target) ||
        event.target.closest?.("[data-sidebar-flyout-trigger]")
      ) {
        return;
      }
      setFlyoutState(null);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setFlyoutState(null);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [flyoutMenu]);

  const isActiveRoute = useCallback((item) => matchesRoute(location.pathname, item), [location.pathname]);

  const toggleMenu = (label, event) => {
    if (collapsed) {
      setTooltipState(null);
      if (flyoutMenu?.label === label) {
        setFlyoutState(null);
        return;
      }
      const rect = event.currentTarget.getBoundingClientRect();
      const targetItem = allNavItems.find((item) => item.label === label);
      const estimatedHeight = 64 + (targetItem?.children?.length || 0) * 50;
      const top = Math.max(12, Math.min(rect.top, window.innerHeight - estimatedHeight - 16));
      setFlyoutState({ pathname: location.pathname, label, top, left: rect.right + 14 });
      return;
    }

    setMenuState({
      pathname: location.pathname,
      label: openMenu === label ? null : label,
    });
  };

  const activeFlyoutItem = flyoutMenu
    ? allNavItems.find((item) => item.label === flyoutMenu.label && item.children)
    : null;

  return (
    <>
      {/* ========== MOBILE OVERLAY ========== */}
      <div
        onClick={onClose}
        aria-hidden={!isOpen}
        className={`fixed inset-0 z-40 bg-[#09110f]/68 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          isOpen ? "visible opacity-100" : "invisible opacity-0"
        }`}
      />

      {/* ========== SIDEBAR ========== */}
      <aside
        ref={sidebarRef}
        aria-label="Admin navigation"
        className={`
          admin-sidebar fixed top-0 left-0 z-50 isolate flex h-full flex-col
          border-r border-[#d79b6f]/18 font-sans
          transition-[width,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          ${collapsed ? "w-full lg:w-20" : "w-full max-w-[21rem] lg:w-[20.5rem]"}
        `}
      >
        {/* ========== BRAND HEADER ========== */}
        <div
          className={`relative z-20 flex min-h-[76px] shrink-0 items-center border-b border-white/[0.08] bg-white/[0.02] py-3 ${
            collapsed ? "justify-center px-2.5" : "justify-between px-4"
          }`}
        >
          <Link
            to="/admin"
            onClick={() => isOpen && onClose()}
            className={`group flex min-w-0 items-center ${collapsed ? "justify-center" : "gap-3.5"}`}
            title="Shiva Furniture's Admin"
          >
            <span className="admin-sidebar-crest relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl p-1 transition-transform duration-300 group-hover:scale-105">
              <img
                src="/images/shiva-furnitures-emblem.png"
                alt="Shiva Furniture's logo"
                className="h-full w-full object-contain"
              />
            </span>

            {!collapsed && (
              <span className="min-w-0 leading-none">
                <span className="flex items-center gap-2">
                  <span className="truncate font-serif text-[1.3rem] font-bold tracking-[0.02em] text-[#fffaf0]">
                    Shiva
                  </span>
                  <span className="shrink-0 rounded-full bg-[#246f63]/55 px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.16em] text-[#b8ecde] ring-1 ring-[#66c2b1]/30">
                    Admin
                  </span>
                </span>
                <span className="mt-1.5 block text-[9.5px] font-bold uppercase tracking-[0.28em] text-[#ebb990]">
                  Furniture&apos;s
                </span>
                <span className="mt-2 block h-[1.5px] w-16 rounded-full bg-gradient-to-r from-[#e07d34] via-[#ab440d]/60 to-transparent" />
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-[#eee8df] transition-all hover:border-[#e08b4f]/40 hover:bg-[#ab440d]/25 hover:text-[#fffaf0] lg:hidden"
            aria-label="Close admin menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* ========== COLLAPSE TOGGLE BUTTON ========== */}
        <button
          type="button"
          onClick={handleToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`
            absolute -right-3.5 top-[62px] z-50 hidden h-7 w-7 items-center justify-center rounded-full
            border border-[#dcc8b2] bg-[#fffaf0] text-[#322217]
            shadow-[0_4px_14px_rgba(12,18,16,0.28)]
            transition-all duration-200 hover:scale-110 hover:border-[#ab440d] hover:bg-[#ab440d] hover:text-[#fffaf0]
            ${isOpen ? "lg:flex" : "lg:hidden"}
          `}
        >
          <ChevronLeft
            className={`h-4 w-4 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`}
          />
        </button>

        {/* ========== NAVIGATION ========== */}
        <nav
          onScroll={() => {
            if (flyoutState) setFlyoutState(null);
            if (tooltipState) setTooltipState(null);
          }}
          className={`admin-sidebar-nav relative z-20 flex-1 overflow-y-auto overflow-x-hidden py-3.5 ${
            collapsed ? "flex flex-col justify-center space-y-3 px-2.5" : "space-y-5 px-3"
          }`}
        >
          {navGroups.map((group, groupIndex) => (
            <div key={group.section} className={collapsed ? "space-y-2.5" : "space-y-2"}>
              {/* Section Eyebrow / Divider */}
              {!collapsed ? (
                <div className="flex items-center gap-2 px-3 pb-0.5">
                  <span className="h-1 w-1 rounded-full bg-[#e38c49]/80" />
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#b8c6c1]/65">
                    {group.section}
                  </p>
                  <span className="h-px flex-1 bg-gradient-to-r from-white/[0.1] to-transparent" />
                </div>
              ) : (
                groupIndex > 0 && (
                  <div className="mx-auto mb-2.5 h-px w-7 bg-gradient-to-r from-transparent via-[#e8b893]/35 to-transparent" />
                )
              )}

              {/* Section Items */}
              <div className="space-y-2">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const totalOrderBadge = item.label === "Orders" ? orderCounts.all : 0;
                  const newOrderBadge = item.label === "Orders" ? orderCounts.new : 0;

                  /* ===== DROPDOWN ITEM ===== */
                  if (item.children) {
                    const isMenuOpen = !collapsed && openMenu === item.label;
                    const isFlyoutOpen = collapsed && flyoutMenu?.label === item.label;
                    const isAnyChildActive = isActiveRoute(item);
                    const submenuId = `sidebar-submenu-${item.label.toLowerCase().replace(/\s+/g, "-")}`;

                    return (
                      <div key={item.label} className="space-y-1.5">
                        <button
                          type="button"
                          data-sidebar-flyout-trigger={item.label}
                          aria-expanded={collapsed ? isFlyoutOpen : isMenuOpen}
                          aria-controls={collapsed ? undefined : submenuId}
                          aria-label={item.label}
                          onClick={(event) => toggleMenu(item.label, event)}
                          onMouseEnter={(event) => {
                            if (!isFlyoutOpen) {
                              showTooltip(
                                `${item.label}${totalOrderBadge > 0 ? ` (${totalOrderBadge})` : ""}`,
                                event
                              );
                            }
                          }}
                          onMouseLeave={hideTooltip}
                          onFocus={(event) => {
                            if (!isFlyoutOpen) {
                              showTooltip(
                                `${item.label}${totalOrderBadge > 0 ? ` (${totalOrderBadge})` : ""}`,
                                event
                              );
                            }
                          }}
                          onBlur={hideTooltip}
                          className={`
                            group relative flex w-full items-center rounded-xl border transition-all duration-200
                            ${collapsed ? "justify-center p-1.5" : "gap-2.5 px-2.5 py-2.5"}
                            ${isAnyChildActive
                              ? "admin-sidebar-parent-active text-[#fff6ec]"
                              : isMenuOpen || isFlyoutOpen
                                ? "admin-sidebar-parent-open text-[#fffaf0]"
                                : "border-transparent text-[#e2ddd4] hover:border-white/[0.08] hover:bg-white/[0.055] hover:text-[#fffaf0]"
                            }
                          `}
                        >
                          <span
                            className={`
                              relative flex shrink-0 items-center justify-center rounded-[10px] transition-all duration-200
                              ${collapsed ? "h-9 w-9" : "h-8 w-8"}
                              ${isAnyChildActive
                                ? "admin-sidebar-icon-active"
                                : "bg-white/[0.05] text-[#c7d4cf] ring-1 ring-white/[0.06] group-hover:bg-[#d26920]/20 group-hover:text-[#ffd6ae] group-hover:ring-[#e08b4f]/35"
                              }
                            `}
                          >
                            <Icon className={`${collapsed ? "h-[18px] w-[18px]" : "h-[16px] w-[16px]"} transition-transform duration-200 group-hover:scale-105`} />
                            {collapsed && newOrderBadge > 0 && (
                              <span
                                aria-hidden="true"
                                className="admin-sidebar-pulse absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#f08b3e] ring-2 ring-[#13221f]"
                              />
                            )}
                          </span>

                          {!collapsed && (
                            <>
                              <span className="flex min-w-0 flex-1 items-center gap-2 text-left text-[13.5px] font-semibold tracking-[0.01em]">
                                <span className="truncate">{item.label}</span>
                                {totalOrderBadge > 0 && (
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold leading-none ${
                                      newOrderBadge > 0
                                        ? "bg-gradient-to-r from-[#d46922] to-[#ab440d] text-[#fffaf0] shadow-[0_2px_10px_rgba(171,68,13,0.42)]"
                                        : "bg-white/[0.1] text-[#f2e2d1] ring-1 ring-white/[0.12]"
                                    }`}
                                  >
                                    {newOrderBadge > 0 && (
                                      <span className="admin-sidebar-pulse h-1.5 w-1.5 rounded-full bg-[#ffe6c7]" />
                                    )}
                                    {totalOrderBadge}
                                  </span>
                                )}
                              </span>

                              <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 ${
                                  isMenuOpen
                                    ? "bg-[#e38c49]/18 text-[#ffd5ad]"
                                    : "bg-white/[0.04] text-[#b9c6c1] group-hover:bg-white/[0.08] group-hover:text-[#fffaf0]"
                                }`}
                              >
                                <ChevronDown
                                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                                    isMenuOpen ? "rotate-180" : ""
                                  }`}
                                />
                              </span>
                            </>
                          )}
                        </button>

                        {/* ===== EXPANDED SUB MENU (SMOOTH GRID ACCORDION) ===== */}
                        {!collapsed && (
                          <div
                            id={submenuId}
                            data-open={isMenuOpen ? "true" : "false"}
                            className="admin-sidebar-submenu"
                            aria-hidden={!isMenuOpen}
                          >
                            <div className="admin-sidebar-submenu-inner">
                              <div className="relative ml-[25.5px] mt-2.5 space-y-2.5 border-l border-[#e3a776]/24 pb-2 pl-3.5">
                                {item.children.map((sub) => {
                                  const SubIcon = sub.icon;
                                  const isActive = isActiveRoute(sub);
                                  const badgeCount = sub.countKey ? orderCounts[sub.countKey] : 0;

                                  return (
                                    <NavLink
                                      key={sub.path}
                                      to={sub.path}
                                      end={sub.exact}
                                      tabIndex={isMenuOpen ? 0 : -1}
                                      aria-current={isActive ? "page" : undefined}
                                      onClick={() => isOpen && onClose()}
                                      className={`
                                        group/sub relative flex min-h-11 items-center gap-2.5 rounded-lg border px-2.5 py-2.5 text-[12.5px] font-medium tracking-[0.01em] transition-all duration-200
                                        ${isActive
                                          ? "admin-sidebar-sub-active text-[#ffe4c4]"
                                          : "border-transparent text-[#cbd3ce] hover:border-[#e3a776]/20 hover:bg-white/[0.05] hover:text-[#fff6ec]"
                                        }
                                      `}
                                    >
                                      {/* Tree node dot */}
                                      <span
                                        aria-hidden="true"
                                        className={`absolute -left-[18px] top-1/2 h-[7px] w-[7px] -translate-y-1/2 rounded-full border transition-all duration-200 ${
                                          isActive
                                            ? "border-[#ffd9b3] bg-[#e27c32] shadow-[0_0_8px_rgba(226,124,50,0.85)]"
                                            : "border-[#e3a776]/35 bg-[#12221f] group-hover/sub:border-[#f0ad75] group-hover/sub:bg-[#e27c32]/70"
                                        }`}
                                      />
                                      <SubIcon
                                        className={`h-[15px] w-[15px] shrink-0 transition-transform duration-200 group-hover/sub:scale-110 ${
                                          isActive
                                            ? "text-[#f7bc84]"
                                            : "text-[#9cb1aa] group-hover/sub:text-[#f1c79f]"
                                        }`}
                                      />
                                      <span className="min-w-0 flex-1 truncate leading-snug">{sub.label}</span>
                                      {badgeCount > 0 && (
                                        <span
                                          className={`ml-auto min-w-[20px] rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold leading-none ${getSubBadgeClasses(
                                            sub.countKey,
                                            isActive
                                          )}`}
                                        >
                                          {badgeCount}
                                        </span>
                                      )}
                                    </NavLink>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  }

                  /* ===== NORMAL ITEM ===== */
                  const isActive = isActiveRoute(item);

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.exact}
                      aria-current={isActive ? "page" : undefined}
                      aria-label={collapsed ? item.label : undefined}
                      onClick={() => {
                        closeMenuState();
                        if (isOpen) onClose();
                      }}
                      onMouseEnter={(event) => showTooltip(item.label, event)}
                      onMouseLeave={hideTooltip}
                      onFocus={(event) => showTooltip(item.label, event)}
                      onBlur={hideTooltip}
                      className={`
                        group relative flex items-center rounded-xl border transition-all duration-200
                        ${collapsed ? "justify-center p-1.5" : "gap-2.5 px-2.5 py-2.5"}
                        ${isActive
                          ? "admin-sidebar-active text-[#fffaf0]"
                          : "border-transparent text-[#e2ddd4] hover:border-white/[0.08] hover:bg-white/[0.055] hover:text-[#fffaf0]"
                        }
                      `}
                    >
                      <span
                        className={`
                          flex shrink-0 items-center justify-center rounded-[10px] transition-all duration-200
                          ${collapsed ? "h-9 w-9" : "h-8 w-8"}
                          ${isActive
                            ? "admin-sidebar-icon-active"
                            : "bg-white/[0.05] text-[#c7d4cf] ring-1 ring-white/[0.06] group-hover:bg-[#d26920]/20 group-hover:text-[#ffd6ae] group-hover:ring-[#e08b4f]/35"
                          }
                        `}
                      >
                        <Icon className={`${collapsed ? "h-[18px] w-[18px]" : "h-[16px] w-[16px]"} transition-transform duration-200 group-hover:scale-105`} />
                      </span>

                      {!collapsed && (
                        <>
                          <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold tracking-[0.01em]">
                            {item.label}
                          </span>
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#f6bc84] shadow-[0_0_8px_rgba(246,188,132,0.8)]"
                            />
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* ========== PINNED FOOTER DOCK ========== */}
        <div className="relative z-20 shrink-0 border-t border-white/[0.08] bg-black/22 p-2.5 backdrop-blur-sm">
          {!collapsed ? (
            <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-white/[0.045] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              {/* Profile & Quick Settings Row */}
              <div className="flex items-center gap-2.5 p-2.5">
                <Link
                  to="/admin/profile"
                  onClick={() => isOpen && onClose()}
                  className="group flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-0.5 transition-colors hover:text-[#fffaf0]"
                >
                  <span className="relative h-9 w-9 shrink-0">
                    <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#d9742a] to-[#8f3509] text-xs font-black text-[#fffaf0] shadow-[0_4px_12px_rgba(171,68,13,0.35)] ring-1 ring-[#f2c499]/35">
                      {userAvatar ? (
                        <img src={userAvatar} alt={userName} className="h-full w-full object-cover" />
                      ) : (
                        userName.charAt(0).toUpperCase()
                      )}
                    </span>
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#101c1a]"
                    />
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-[13px] font-bold text-[#fffaf0]">
                      {userName}
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-[#e6ba94]/85">
                      {userRole}
                    </span>
                  </span>
                </Link>

                <NavLink
                  to="/admin/settings"
                  onClick={() => isOpen && onClose()}
                  aria-label="Settings"
                  title="Settings"
                  className={({ isActive }) =>
                    `flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 ${
                      isActive
                        ? "border-[#e5a879]/40 bg-[#ab440d]/35 text-[#ffe1be]"
                        : "border-white/[0.08] bg-white/[0.04] text-[#bfd0ca] hover:border-[#e39c64]/35 hover:bg-[#ab440d]/22 hover:text-[#fffaf0]"
                    }`
                  }
                >
                  <Settings className="h-4 w-4 transition-transform duration-300 hover:rotate-45" />
                </NavLink>
              </div>

              {/* Integrated Back Home Row */}
              <NavLink
                to="/"
                end
                onClick={() => {
                  closeMenuState();
                  if (isOpen) onClose();
                }}
                className="group flex items-center gap-2.5 border-t border-white/[0.08] bg-white/[0.02] px-3 py-2.5 text-[#e8e1d5] transition-all duration-200 hover:bg-gradient-to-r hover:from-[#ab440d]/22 hover:to-[#184f47]/30 hover:text-[#fffaf0]"
              >
                <Home className="h-[16px] w-[16px] shrink-0 text-[#ebb990] transition-transform duration-200 group-hover:scale-110" />
                <span className="flex-1 text-[12.5px] font-semibold tracking-[0.01em]">
                  Back Home
                </span>
                <ArrowUpRight className="h-4 w-4 text-[#b8c6c1] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#ffd8b0]" />
              </NavLink>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/[0.09] bg-white/[0.045] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <Link
                to="/admin/profile"
                onClick={() => {
                  hideTooltip();
                  if (isOpen) onClose();
                }}
                onMouseEnter={(event) => showTooltip(`${userName} · ${userRole}`, event)}
                onMouseLeave={hideTooltip}
                onFocus={(event) => showTooltip(`${userName} · ${userRole}`, event)}
                onBlur={hideTooltip}
                aria-label={`${userName} profile`}
                className="group relative flex h-10 w-10 items-center justify-center"
              >
                <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#d9742a] to-[#8f3509] text-xs font-black text-[#fffaf0] shadow-[0_4px_12px_rgba(171,68,13,0.35)] ring-1 ring-[#f2c499]/35 transition-transform duration-200 group-hover:scale-105">
                  {userAvatar ? (
                    <img src={userAvatar} alt={userName} className="h-full w-full object-cover" />
                  ) : (
                    userName.charAt(0).toUpperCase()
                  )}
                </span>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0e1816]"
                />
              </Link>

              <span aria-hidden="true" className="h-px w-6 bg-white/[0.1]" />

              <NavLink
                to="/admin/settings"
                onClick={() => {
                  hideTooltip();
                  if (isOpen) onClose();
                }}
                onMouseEnter={(event) => showTooltip("Settings", event)}
                onMouseLeave={hideTooltip}
                onFocus={(event) => showTooltip("Settings", event)}
                onBlur={hideTooltip}
                aria-label="Settings"
                className={({ isActive }) =>
                  `flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-200 ${
                    isActive
                      ? "bg-[#ab440d]/35 text-[#ffe1be]"
                      : "text-[#bfd0ca] hover:bg-[#ab440d]/22 hover:text-[#fffaf0]"
                  }`
                }
              >
                <Settings className="h-4 w-4 transition-transform duration-300 hover:rotate-45" />
              </NavLink>

              <NavLink
                to="/"
                end
                aria-label="Back Home"
                onClick={() => {
                  closeMenuState();
                  if (isOpen) onClose();
                }}
                onMouseEnter={(event) => showTooltip("Back Home", event)}
                onMouseLeave={hideTooltip}
                onFocus={(event) => showTooltip("Back Home", event)}
                onBlur={hideTooltip}
                className="group flex h-9 w-9 items-center justify-center rounded-xl text-[#ebb990] transition-all duration-200 hover:bg-gradient-to-r hover:from-[#ab440d]/25 hover:to-[#184f47]/35 hover:text-[#fffaf0]"
              >
                <Home className="h-[17px] w-[17px] shrink-0 transition-transform duration-200 group-hover:scale-110" />
              </NavLink>
            </div>
          )}
        </div>
      </aside>

      {/* ========== COLLAPSED HOVER TOOLTIP ========== */}
      {collapsed && tooltip && !flyoutMenu && (
        <div
          role="tooltip"
          style={{ top: `${tooltip.top}px`, left: `${tooltip.left}px` }}
          className="admin-sidebar-tooltip pointer-events-none fixed z-[75] hidden -translate-y-1/2 whitespace-nowrap rounded-lg px-2.5 py-1.5 font-sans text-xs font-semibold text-[#fffaf0] lg:block"
        >
          {tooltip.label}
        </div>
      )}

      {/* ========== COLLAPSED FLYOUT POPOVER ========== */}
      {collapsed && activeFlyoutItem && (
        <div
          ref={flyoutRef}
          style={{ top: `${flyoutMenu.top}px`, left: `${flyoutMenu.left}px` }}
          className="admin-sidebar-flyout fixed z-[80] hidden w-60 rounded-2xl p-2 font-sans lg:block"
        >
          <div className="mb-1.5 flex items-center justify-between border-b border-white/[0.08] px-2.5 pb-2 pt-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#f1c79f]">
              {activeFlyoutItem.label}
            </span>
            {activeFlyoutItem.label === "Orders" && orderCounts.all > 0 && (
              <span className="rounded-full bg-gradient-to-r from-[#d46922] to-[#ab440d] px-2 py-0.5 text-[10px] font-bold text-[#fffaf0]">
                {orderCounts.all}
              </span>
            )}
          </div>
          <div className="space-y-2.5">
            {activeFlyoutItem.children.map((sub) => {
              const SubIcon = sub.icon;
              const isActive = isActiveRoute(sub);
              const badgeCount = sub.countKey ? orderCounts[sub.countKey] : 0;

              return (
                <NavLink
                  key={sub.path}
                  to={sub.path}
                  end={sub.exact}
                  onClick={() => setFlyoutState(null)}
                  className={`flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-[12.5px] font-medium transition-all ${
                    isActive
                      ? "admin-sidebar-sub-active text-[#ffe4c4]"
                      : "border-transparent text-[#d5ddd9] hover:border-[#e3a776]/20 hover:bg-white/[0.06] hover:text-[#fffaf0]"
                  }`}
                >
                  <SubIcon
                    className={`h-4 w-4 shrink-0 ${isActive ? "text-[#f7bc84]" : "text-[#9eb4ad]"}`}
                  />
                  <span className="flex-1 truncate">{sub.label}</span>
                  {badgeCount > 0 && (
                    <span
                      className={`min-w-[20px] rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold leading-none ${getSubBadgeClasses(
                        sub.countKey,
                        isActive
                      )}`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
