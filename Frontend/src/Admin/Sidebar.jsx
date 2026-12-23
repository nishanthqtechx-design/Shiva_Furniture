import { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  ClipboardList,
  PackageCheck,
  PackageSearch,
  PackagePlus,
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
} from "lucide-react";

import { useAuth } from "../PrivateRouter/AuthContext";
import api from "../api";

/* ================= NAV ITEMS ================= */
const navItems = [
  { path: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },


   {
    label: "Orders",
    icon: ShoppingCart,
    children: [
      { path: "/admin/orders/new", label: "New Orders", icon: ClipboardList },
      { path: "/admin/orders/all", label: "All Orders", icon: PackageCheck },
      { path: "/admin/orders/delivery", label: "Delivery Orders", icon: Truck },
      { path: "/admin/orders/cancelled", label: "Cancelled Orders", icon: XCircle },
    ],
  },
  {
    label: "Inventory",
    icon: Package,
    children: [
      { path: "/admin/products/all", label: "All Products", icon: PackageSearch },
      { path: "/admin/products/add", label: "Add Product", icon: PackagePlus },
      { path: "/admin/combos", label: "Combos", icon: PackagePlus },
      { path: "/admin/products/category", label: "Categories", icon: Layers },
      { path: "/admin/products/stock", label: "Stock Details", icon: Warehouse, exact: true },
      { path: "/admin/products/stock/movements", label: "Stock Movements", icon: ArrowLeftRight },
    ],
  },

  { path: "/admin/orders/billing", label: "Billing", icon: ReceiptText },
  { path: "/admin/users/all", label: "Customers", icon: UsersRound },
  { path: "/admin/reports", label: "Reports", icon: BarChart3 },
  {
    label: "Dealers",
    icon: Handshake,
    children: [
      { path: "/admin/dealers", label: "Dealers List", icon: ContactRound },
      { path: "/admin/invoices/add", label: "New Invoice", icon: FilePlus2 },
    ],
  },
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

  { path: "/", label: "Back Home", icon: Home },
];

/* ================= SIDEBAR ================= */
const Sidebar = ({ isOpen, onClose, collapsed, onToggleCollapse }) => {
  const { profileName } = useAuth();
  const location = useLocation();
  const [orderCounts, setOrderCounts] = useState({
    all: 0,
    new: 0,
    delivery: 0,
    cancelled: 0,
  });

  /* ================= FETCH ORDER COUNTS ================= */
  useEffect(() => {
    const fetchOrderCounts = async () => {
      try {
        const response = await api.get("/orders");
        const orders = response.data.data || [];

        const counts = {
          all: orders.length,
          new: orders.filter(o => o.status === "New Order" || o.status === "Order Placed").length,
          delivery: orders.filter(o => o.status === "Delivery" || o.status === "Shipped").length,
          cancelled: orders.filter(o => o.status === "Cancelled").length,
        };

        setOrderCounts(counts);
      } catch (error) {
        console.error("Error fetching order counts:", error);
      }
    };

    fetchOrderCounts();
    // Refresh counts every 30 seconds
    const interval = setInterval(fetchOrderCounts, 30000);
    return () => clearInterval(interval);
  }, []);
  /* ================= ACTIVE ROUTE MAP ================= */
  const activeRouteMap = {
    "/admin/products": ["/admin/products/all", "/admin/products/add", "/admin/products/category", "/admin/combos"],
    "/admin/orders": ["/admin/orders/all", "/admin/orders/new", "/admin/orders/billing", "/admin/orders/delivery", "/admin/orders/cancelled"],
    "/admin/users": ["/admin/users/all"],
  };

  /* ================= HELPERS & LOGIC ================= */
  const isActiveRoute = (item) => {
    const currentPath = location.pathname;

    // 1. Strict exact match for root routes to prevent Dashboard/BackHome overlap
    if (item.path === "/" || item.path === "/admin" || item.exact) {
      return currentPath === item.path;
    }

    // 2. Dropdown parent check: check if any child is perfectly active or a sub-path
    if (item.children) {
      return item.children.some(child =>
        currentPath === child.path || currentPath.startsWith(child.path + "/")
      );
    }

    // 3. Normal item check: match exact or match as a parent path (with boundary)
    if (item.path) {
      return currentPath === item.path || currentPath.startsWith(item.path + "/");
    }

    return false;
  };

  const [openMenu, setOpenMenu] = useState(() => {
    const activeItem = navItems.find(item => item.children && isActiveRoute(item));
    return activeItem ? activeItem.label : null;
  });

  /* Dropdown logic - only one open at a time */
  const toggleMenu = (label) => {
    setOpenMenu(prev => prev === label ? null : label);
  };

  return (
    <>
      {/* ========== MOBILE OVERLAY ========== */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-[#0b1110]/65 backdrop-blur-sm lg:hidden
        transition-opacity ${isOpen ? "opacity-100 visible" : "opacity-0 invisible"}`}
      />

      {/* ========== SIDEBAR ========== */}
      <aside
        className={`
        fixed top-0 left-0 z-50 isolate h-full
        border-r border-[#ab440d]/20
        font-sans
        
        flex flex-col transition-all duration-300
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
        ${collapsed ? "lg:w-20 w-full" : "w-full lg:w-[19rem]"}
      `}
        style={{
          background:
            "radial-gradient(ellipse at 88% 18%, rgba(171, 68, 13, 0.18), transparent 38%), radial-gradient(ellipse at 12% 58%, rgba(25, 117, 103, 0.2), transparent 46%), linear-gradient(180deg, #211710 0%, #172522 52%, #111917 100%)",
        }}
      >
        {/* ========== LOGO ========== */}
        <div className="relative z-10 flex min-h-[84px] items-center justify-between border-b border-[#ab440d]/20 bg-white/[0.02] px-4 py-3">
          <div className={`flex min-w-0 items-center ${collapsed ? "justify-center" : "gap-3"}`}>
            <img
              src="/images/shiva-furnitures-logo-transparent.png"
              alt="Shiva Furniture's logo"
              className={collapsed ? "h-10 w-8 object-contain" : "h-[58px] w-auto max-w-[44px] shrink-0 object-contain"}
            />
            {!collapsed && (
              <span className="min-w-0 leading-none">
                <span className="block font-serif text-lg font-bold tracking-wide text-[#fffaf0]">Shiva</span>
                <span className="mt-1 block text-[9px] font-bold uppercase tracking-[0.24em] text-[#f1d2bf]">Furniture's</span>
                <span className="mt-2 block h-px w-12 bg-gradient-to-r from-[#ab440d] to-transparent" />
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-xl border border-transparent p-2 text-white/70 transition-all hover:border-[#ab440d]/30 hover:bg-[#ab440d]/10 hover:text-[#ab440d] lg:hidden"
            aria-label="Close admin menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* ========== NAVIGATION ========== */}
        <nav className="relative z-20 flex-1 space-y-1.5 overflow-y-auto px-3 py-5 hide-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;

            /* ===== DROPDOWN ITEM ===== */
            if (item.children) {
              const isMenuOpen = openMenu === item.label;
              const isAnyChildActive = isActiveRoute(item);

              return (
                <div key={item.label} className="space-y-2">
                  <button
                    onClick={() => toggleMenu(item.label)}
                    className={`
                      group flex w-full items-center gap-3 rounded-xl border px-4 py-3 transition-all
                      ${isMenuOpen || isAnyChildActive
                        ? "border-[#ab440d]/25 bg-[#17433f]/90 text-[#f1d2bf] shadow-[inset_3px_0_0_#ab440d,0_8px_24px_rgba(0,0,0,0.14)]"
                        : "border-transparent text-[#eee8df] hover:border-white/10 hover:bg-white/[0.06] hover:text-white"
                      }
                    `}
                  >
                    <Icon className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110" />

                    {!collapsed && (
                      <>
                        <span className="flex-1 text-left text-sm font-semibold tracking-wide">
                          {item.label}
                          {item.label === "Orders" && orderCounts.all > 0 && (
                            <span className="ml-2 inline-block rounded-full bg-[#ab440d] px-2 py-0.5 text-xs font-bold text-[#2b1b10]">
                              {orderCounts.all}
                            </span>
                          )}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${isMenuOpen ? "rotate-180" : ""
                            }`}
                        />
                      </>
                    )}
                  </button>

                  {/* ===== SUB MENU ===== */}
                  {!collapsed && (
                    <div
                      className={`relative ml-5 space-y-1.5 overflow-y-auto border-l border-[#ab440d]/25 pl-3 hide-scrollbar transition-all duration-300
                      ${isMenuOpen ? "z-30 max-h-60 opacity-100 py-1" : "z-0 max-h-0 opacity-0"}`}
                    >
                      {item.children.map((sub) => {
                        const SubIcon = sub.icon;
                        const isActive = sub.exact
                          ? location.pathname === sub.path
                          : location.pathname === sub.path || location.pathname.startsWith(sub.path);

                        // Get count badge for this item
                        let badgeCount = 0;
                        if (sub.label === "New Orders") badgeCount = orderCounts.new;
                        else if (sub.label === "All Orders") badgeCount = orderCounts.all;
                        else if (sub.label === "Delivery Orders") badgeCount = orderCounts.delivery;
                        else if (sub.label === "Cancelled Orders") badgeCount = orderCounts.cancelled;

                        return (
                          <NavLink
                            key={sub.path}
                            to={sub.path}
                            onClick={() => isOpen && onClose()}
                            className={`
                              group flex items-center gap-3 rounded-lg border px-3 py-2.5 text-xs font-medium tracking-wide transition-all
                              ${isActive
                                ? "border border-[#ab440d]/30 bg-[#155048] text-[#f1d2bf] shadow-[inset_3px_0_0_#ab440d,0_6px_18px_rgba(0,0,0,0.18)]"
                                : "border-transparent text-[#d9d7d1] hover:border-[#ab440d]/25 hover:bg-[#ab440d]/15 hover:text-[#f1d2bf]"
                              }
                            `}
                          >
                            <SubIcon className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                            <span className="flex-1">{sub.label}</span>
                            {badgeCount > 0 && (
                              <span className="ml-auto min-w-fit rounded-full bg-[#ab440d]/20 px-2 py-0.5 text-[10px] font-bold text-[#f1d2bf]">
                                {badgeCount}
                              </span>
                            )}
                          </NavLink>
                        );
                      })}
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
                onClick={() => {
                  setOpenMenu(null);
                  if (isOpen) onClose();
                }}
                className={`
                  group flex items-center gap-3 rounded-xl border px-4 py-3 transition-all
                  ${isActive
                    ? "border-[#ab440d]/35 bg-gradient-to-r from-[#165149] to-[#123d38] text-[#ffdc98] shadow-[inset_3px_0_0_#ab440d,0_8px_24px_rgba(0,0,0,0.2)]"
                    : "border-transparent text-[#eee8df] hover:border-white/10 hover:bg-white/[0.06] hover:text-white"
                  }
                `}
              >
                <Icon className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                {!collapsed && <span className="text-sm font-semibold tracking-wide">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

       
        {/* ========== COLLAPSE BUTTON ========== */}
        <button
          onClick={onToggleCollapse}
          className={`
            hidden absolute -right-3 top-1/2 -translate-y-1/2
            ${isOpen ? "lg:flex" : "lg:hidden"}
            w-6 h-6 rounded-full
            border border-[#ab440d]/70 bg-gradient-to-br from-[#ab440d] to-[#ab440d]
            shadow-[0_4px_12px_rgba(171, 68, 13,0.3)]
            items-center justify-center
            text-[#28180c] hover:brightness-110 hover:scale-110 transition-all z-50
          `}
        >
          <ChevronLeft
            className={`w-4 h-4 transition-transform ${collapsed ? "rotate-180" : ""
              }`}
          />
        </button>
      </aside>
    </>
  );
};

export default Sidebar;
